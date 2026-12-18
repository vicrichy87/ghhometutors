import { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import { supabase } from '../../lib/supabaseClient';

function AdminWorkspace({ profile }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('tutors');
  const [verificationFilter, setVerificationFilter] = useState('all');

  const [profiles, setProfiles] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [banner, setBanner] = useState({ type: '', text: '' });

  async function loadAdminData() {
    setLoading(true);
    setBanner({ type: '', text: '' });

    const [profilesRes, tutorsRes, bookingsRes, paymentsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, email, phone, role, location, is_active, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('tutor_profiles')
        .select(
          'id, headline, hourly_rate_ghs, mode, verification_status, is_published, id_document_url, rating_avg, review_count, updated_at'
        )
        .order('updated_at', { ascending: false }),
      supabase
        .from('booking_requests')
        .select(
          'id, requester_id, tutor_id, subject, student_level, preferred_mode, sessions_per_week, proposed_rate_ghs, status, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('payments')
        .select('id, user_id, booking_id, purpose, reference, amount_ghs, currency, status, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    const firstError =
      profilesRes.error || tutorsRes.error || bookingsRes.error || paymentsRes.error;

    if (firstError) {
      setBanner({ type: 'error', text: firstError.message });
    }

    setProfiles(profilesRes.data || []);
    setTutors(tutorsRes.data || []);
    setBookings(bookingsRes.data || []);
    setPayments(paymentsRes.data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  const profileMap = useMemo(() => {
    const map = new Map();
    for (const p of profiles) map.set(p.id, p);
    return map;
  }, [profiles]);

  const stats = useMemo(() => {
    const pendingVerifications = tutors.filter(
      (t) => t.verification_status === 'pending'
    ).length;
    const publishedTutors = tutors.filter((t) => t.is_published).length;
    const successfulGhs = payments
      .filter((p) => p.status === 'success')
      .reduce((sum, p) => sum + Number(p.amount_ghs || 0), 0);

    return {
      totalUsers: profiles.length,
      pendingVerifications,
      publishedTutors,
      totalBookings: bookings.length,
      successfulGhs,
    };
  }, [profiles, tutors, bookings, payments]);

  const filteredTutors = useMemo(() => {
    if (verificationFilter === 'all') return tutors;
    return tutors.filter((t) => t.verification_status === verificationFilter);
  }, [tutors, verificationFilter]);

  const handleTutorUpdate = async (tutorId, patch) => {
    setBusyId(tutorId);
    setBanner({ type: '', text: '' });

    const { error } = await supabase
      .from('tutor_profiles')
      .update(patch)
      .eq('id', tutorId);

    setBusyId('');
    if (error) {
      setBanner({ type: 'error', text: error.message });
      return;
    }

    setTutors((prev) =>
      prev.map((t) => (t.id === tutorId ? { ...t, ...patch } : t))
    );
    setBanner({ type: 'success', text: 'Tutor listing updated.' });
  };

  const handleUserToggleActive = async (userId, nextActive) => {
    setBusyId(userId);
    setBanner({ type: '', text: '' });

    const { error } = await supabase
      .from('profiles')
      .update({ is_active: nextActive })
      .eq('id', userId);

    setBusyId('');
    if (error) {
      setBanner({ type: 'error', text: error.message });
      return;
    }

    setProfiles((prev) =>
      prev.map((p) => (p.id === userId ? { ...p, is_active: nextActive } : p))
    );
    setBanner({
      type: 'success',
      text: `Account ${nextActive ? 'reactivated' : 'suspended'}.`,
    });
  };

  const handleBookingStatusChange = async (bookingId, status) => {
    setBusyId(bookingId);
    setBanner({ type: '', text: '' });

    const { error } = await supabase
      .from('booking_requests')
      .update({ status })
      .eq('id', bookingId);

    setBusyId('');
    if (error) {
      setBanner({ type: 'error', text: error.message });
      return;
    }

    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
    );
    setBanner({ type: 'success', text: `Booking marked as ${status}.` });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <>
      <Head>
        <title>Admin Dashboard | GH Home Tutors</title>
      </Head>

      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/" className="font-bold text-slate-900">
                GH Home <span className="text-emerald-700">Tutors</span>
              </Link>
              <span className="rounded-full bg-slate-900 text-white px-2.5 py-0.5 text-xs font-semibold">
                Admin
              </span>
            </div>

            <div className="flex items-center gap-3 text-sm">
              <Link href="/tutors" className="text-slate-600 hover:text-slate-900">
                Directory
              </Link>
              <button
                type="button"
                onClick={loadAdminData}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg bg-slate-900 text-white px-3 py-1.5 font-medium hover:bg-slate-800"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Operations Console</h1>
            <p className="text-sm text-slate-500">
              Signed in as {profile.full_name} ({profile.email})
            </p>
          </div>

          {banner.text && (
            <div
              className={`p-3.5 rounded-xl text-sm border ${
                banner.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              {banner.text}
            </div>
          )}

          {/* KPI Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Total Users</p>
              <p className="text-2xl font-extrabold mt-1">{stats.totalUsers}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Pending Verifications</p>
              <p className="text-2xl font-extrabold text-amber-700 mt-1">
                {stats.pendingVerifications}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Published Tutors</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                {stats.publishedTutors}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Bookings</p>
              <p className="text-2xl font-extrabold mt-1">{stats.totalBookings}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 col-span-2 lg:col-span-1">
              <p className="text-xs font-medium text-slate-500">Paid Volume</p>
              <p className="text-2xl font-extrabold mt-1">
                GHS {stats.successfulGhs.toFixed(0)}
              </p>
            </div>
          </section>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {[
              { id: 'tutors', label: `Tutor Verification (${tutors.length})` },
              { id: 'users', label: `Users (${profiles.length})` },
              { id: 'bookings', label: `Bookings (${bookings.length})` },
              { id: 'payments', label: `Payments (${payments.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ) : activeTab === 'tutors' ? (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Tutor Verification &amp; Publishing</h2>
                <select
                  value={verificationFilter}
                  onChange={(e) => setVerificationFilter(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="unverified">Unverified</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-3 pr-4">Tutor</th>
                      <th className="py-3 pr-4">Rate</th>
                      <th className="py-3 pr-4">ID Doc</th>
                      <th className="py-3 pr-4">Verification</th>
                      <th className="py-3 pr-4">Published</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTutors.map((t) => {
                      const p = profileMap.get(t.id);
                      const isBusy = busyId === t.id;
                      return (
                        <tr key={t.id}>
                          <td className="py-3.5 pr-4">
                            <div className="font-semibold text-slate-900">
                              {p?.full_name || t.id}
                            </div>
                            <div className="text-xs text-slate-500">
                              {p?.email} • {p?.location || 'No location'}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">
                            {t.hourly_rate_ghs != null
                              ? `GHS ${Number(t.hourly_rate_ghs).toFixed(0)}/hr`
                              : '—'}
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">
                            {t.id_document_url ? (
                              <a
                                href={t.id_document_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-700 font-medium hover:underline"
                              >
                                View ID
                              </a>
                            ) : (
                              <span className="text-slate-400">None</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 capitalize font-medium">
                            {t.verification_status}
                          </td>
                          <td className="py-3.5 pr-4">
                            {t.is_published ? (
                              <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-xs font-semibold">
                                Live
                              </span>
                            ) : (
                              <span className="rounded-full bg-slate-100 text-slate-600 px-2.5 py-0.5 text-xs font-semibold">
                                Draft
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleTutorUpdate(t.id, {
                                  verification_status: 'verified',
                                  is_published: true,
                                })
                              }
                              className="rounded-lg bg-emerald-700 text-white px-2.5 py-1.5 text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                            >
                              Verify &amp; Publish
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleTutorUpdate(t.id, {
                                  verification_status: 'rejected',
                                  is_published: false,
                                })
                              }
                              className="rounded-lg bg-red-50 text-red-700 border border-red-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-red-100 disabled:opacity-50"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleTutorUpdate(t.id, { is_published: !t.is_published })
                              }
                              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
                            >
                              {t.is_published ? 'Unpublish' : 'Publish'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ) : activeTab === 'users' ? (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
              <h2 className="text-lg font-bold mb-4">Registered Users</h2>
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 pr-4">Role</th>
                    <th className="py-3 pr-4">Phone</th>
                    <th className="py-3 pr-4">Location</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profiles.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold">{p.full_name}</div>
                        <div className="text-xs text-slate-500">{p.email}</div>
                      </td>
                      <td className="py-3.5 pr-4 capitalize">{p.role}</td>
                      <td className="py-3.5 pr-4">{p.phone || '—'}</td>
                      <td className="py-3.5 pr-4">{p.location || '—'}</td>
                      <td className="py-3.5 pr-4">
                        {p.is_active ? 'Active' : 'Suspended'}
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          disabled={busyId === p.id || p.role === 'admin'}
                          onClick={() => handleUserToggleActive(p.id, !p.is_active)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
                        >
                          {p.is_active ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : activeTab === 'bookings' ? (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
              <h2 className="text-lg font-bold mb-4">Booking Requests</h2>
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Subject &amp; Level</th>
                    <th className="py-3 pr-4">Requester</th>
                    <th className="py-3 pr-4">Tutor</th>
                    <th className="py-3 pr-4">Mode</th>
                    <th className="py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3.5 pr-4 font-semibold">
                        {b.subject} • {b.student_level}
                      </td>
                      <td className="py-3.5 pr-4">
                        {profileMap.get(b.requester_id)?.full_name || b.requester_id}
                      </td>
                      <td className="py-3.5 pr-4">
                        {profileMap.get(b.tutor_id)?.full_name || b.tutor_id}
                      </td>
                      <td className="py-3.5 pr-4 capitalize">{b.preferred_mode}</td>
                      <td className="py-3.5 text-right">
                        <select
                          value={b.status}
                          disabled={busyId === b.id}
                          onChange={(e) => handleBookingStatusChange(b.id, e.target.value)}
                          className="border border-slate-300 rounded-lg px-2.5 py-1 text-xs bg-white capitalize"
                        >
                          {['pending', 'accepted', 'declined', 'cancelled', 'completed'].map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
              <h2 className="text-lg font-bold mb-4">Payments Audit Log</h2>
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Reference</th>
                    <th className="py-3 pr-4">User</th>
                    <th className="py-3 pr-4">Purpose</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="py-3.5 pr-4 font-mono text-xs">{pay.reference}</td>
                      <td className="py-3.5 pr-4">
                        {profileMap.get(pay.user_id)?.full_name || pay.user_id}
                      </td>
                      <td className="py-3.5 pr-4">{pay.purpose}</td>
                      <td className="py-3.5 pr-4 font-semibold">
                        {pay.currency} {Number(pay.amount_ghs).toFixed(2)}
                      </td>
                      <td className="py-3.5 capitalize">{pay.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </main>
      </div>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      {(props) => <AdminWorkspace {...props} />}
    </ProtectedRoute>
  );
}
