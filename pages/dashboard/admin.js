import { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import { supabase } from '../../lib/supabaseClient';

const ITEMS_PER_PAGE = 10;

function Pagination({ currentPage, totalItems, perPage, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  if (totalPages <= 1) return null;

  const start = (currentPage - 1) * perPage + 1;
  const end = Math.min(currentPage * perPage, totalItems);

  return (
    <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        Showing <span className="font-semibold text-slate-900">{start}–{end}</span> of{' '}
        <span className="font-semibold text-slate-900">{totalItems}</span>
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          &larr; Prev
        </button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`h-7 min-w-[1.75rem] rounded-lg px-2 text-xs font-semibold transition ${
              currentPage === page
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Next &rarr;
        </button>
      </div>
    </div>
  );
}

function AdminConsole({ user, profile }) {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Filters & pagination state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [usersPage, setUsersPage] = useState(1);

  const [tutorSearch, setTutorSearch] = useState('');
  const [tutorStatusFilter, setTutorStatusFilter] = useState('all');
  const [tutorsPage, setTutorsPage] = useState(1);

  const [bookingsPage, setBookingsPage] = useState(1);

  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    async function loadAdminData() {
      setLoading(true);
      setError('');

      try {
        const [{ data: profileRows, error: pErr }, { data: tutorRows, error: tErr }, { data: bookingRows }] =
          await Promise.all([
            supabase
              .from('profiles')
              .select('*')
              .order('created_at', { ascending: false }),
            supabase
              .from('tutor_profiles')
              .select('*')
              .order('updated_at', { ascending: false }),
            supabase
              .from('booking_requests')
              .select('*')
              .order('created_at', { ascending: false }),
          ]);

        if (pErr) throw pErr;
        if (tErr) throw tErr;

        const profileList = profileRows || [];
        const profileMap = {};
        profileList.forEach((p) => {
          profileMap[p.id] = p;
        });

        const enrichedTutors = (tutorRows || []).map((t) => ({
          ...t,
          profile: profileMap[t.id] || null,
        }));

        setUsers(profileList);
        setTutors(enrichedTutors);
        setBookings(bookingRows || []);
      } catch (err) {
        setError(err.message || 'Could not load admin data.');
      } finally {
        setLoading(false);
      }
    }

    loadAdminData();
  }, []);

  // Reset pagination when filters change
  useEffect(() => {
    setUsersPage(1);
  }, [userSearch, userRoleFilter]);

  useEffect(() => {
    setTutorsPage(1);
  }, [tutorSearch, tutorStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.location || '').toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredTutors = useMemo(() => {
    const q = tutorSearch.trim().toLowerCase();
    return tutors.filter((t) => {
      if (
        tutorStatusFilter !== 'all' &&
        (t.verification_status || 'unverified') !== tutorStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      const name = t.profile?.full_name || '';
      const email = t.profile?.email || '';
      const headline = t.headline || '';
      return (
        name.toLowerCase().includes(q) ||
        email.toLowerCase().includes(q) ||
        headline.toLowerCase().includes(q)
      );
    });
  }, [tutors, tutorSearch, tutorStatusFilter]);

  const paginatedUsers = filteredUsers.slice(
    (usersPage - 1) * ITEMS_PER_PAGE,
    usersPage * ITEMS_PER_PAGE
  );

  const paginatedTutors = filteredTutors.slice(
    (tutorsPage - 1) * ITEMS_PER_PAGE,
    tutorsPage * ITEMS_PER_PAGE
  );

  const paginatedBookings = bookings.slice(
    (bookingsPage - 1) * ITEMS_PER_PAGE,
    bookingsPage * ITEMS_PER_PAGE
  );

  const updateUserActive = async (targetUser) => {
    setMessage('');
    setError('');
    const nextActive = !(targetUser.is_active !== false);

    const { error: updateErr } = await supabase
      .from('profiles')
      .update({ is_active: nextActive })
      .eq('id', targetUser.id);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === targetUser.id ? { ...u, is_active: nextActive } : u))
    );
    setMessage(
      `${targetUser.full_name || targetUser.email} is now ${
        nextActive ? 'active' : 'suspended'
      }.`
    );
  };

  const updateTutorVerification = async (tutorId, verification_status) => {
    setMessage('');
    setError('');

    const { error: updateErr } = await supabase
      .from('tutor_profiles')
      .update({ verification_status })
      .eq('id', tutorId);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }

    setTutors((prev) =>
      prev.map((t) => (t.id === tutorId ? { ...t, verification_status } : t))
    );
    setMessage(`Tutor verification updated to "${verification_status}".`);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <>
      <Head>
        <title>Admin Console | GH Home Tutors</title>
      </Head>

      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold text-slate-900">
              GH Home <span className="text-emerald-700">Tutors</span>{' '}
              <span className="ml-1.5 text-xs font-semibold bg-slate-900 text-white px-2 py-0.5 rounded-full">
                Admin
              </span>
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <span className="hidden sm:inline text-slate-500">
                {profile?.full_name || user?.email}
              </span>
              <Link href="/tutors" className="text-slate-600 hover:text-slate-900">
                Directory
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Summary Stats (Clickable) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => {
                setUserRoleFilter('all');
                setUserSearch('');
                setUsersPage(1);
                scrollToSection('admin-users-section');
              }}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-emerald-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Users</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{users.length}</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setTutorStatusFilter('all');
                setTutorSearch('');
                setTutorsPage(1);
                scrollToSection('admin-tutors-section');
              }}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-emerald-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Tutors</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{tutors.length}</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setTutorStatusFilter('verified');
                setTutorSearch('');
                setTutorsPage(1);
                scrollToSection('admin-tutors-section');
              }}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-emerald-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-500 uppercase">Verified Tutors</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                {tutors.filter((t) => t.verification_status === 'verified').length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setBookingsPage(1);
                scrollToSection('admin-bookings-section');
              }}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-emerald-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-500 uppercase">Lesson Requests</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{bookings.length}</p>
            </button>
          </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Tutors</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{tutors.length}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase">Verified Tutors</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                {tutors.filter((t) => t.verification_status === 'verified').length}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase">Lesson Requests</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{bookings.length}</p>
            </div>
          </div>

          {message && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              {message}
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Loading admin console...
            </div>
          ) : (
            <>
              {/* Tutor Verifications List (Paginated: 10 per page) */}
              <section
                id="admin-tutors-section"
                className="bg-white rounded-2xl border border-slate-200 p-6 scroll-mt-20"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Tutor Verifications ({filteredTutors.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Approve or reject tutors before showing the Verified badge.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={tutorSearch}
                      onChange={(e) => setTutorSearch(e.target.value)}
                      placeholder="Search tutor..."
                      className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:border-emerald-600"
                    />
                    <select
                      value={tutorStatusFilter}
                      onChange={(e) => setTutorStatusFilter(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    >
                      <option value="all">All statuses</option>
                      <option value="unverified">Unverified</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                {paginatedTutors.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No tutors match your current filter.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Tutor</th>
                          <th className="py-2.5 pr-4">Headline</th>
                          <th className="py-2.5 pr-4">Rate</th>
                          <th className="py-2.5 pr-4">Published</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedTutors.map((t) => {
                          const status = t.verification_status || 'unverified';
                          return (
                            <tr key={t.id} className="hover:bg-slate-50/70">
                              <td className="py-3 pr-4">
                                <p className="font-semibold text-slate-900">
                                  {t.profile?.full_name || 'Unnamed Tutor'}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {t.profile?.email || 'No email'}
                                </p>
                              </td>
                              <td className="py-3 pr-4 text-slate-600 max-w-xs truncate">
                                {t.headline || '—'}
                              </td>
                              <td className="py-3 pr-4 whitespace-nowrap">
                                {t.hourly_rate_ghs != null
                                  ? `GHS ${Number(t.hourly_rate_ghs).toFixed(0)}`
                                  : '—'}
                              </td>
                              <td className="py-3 pr-4">
                                <span
                                  className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                                    t.is_published
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {t.is_published ? 'Yes' : 'Draft'}
                                </span>
                              </td>
                              <td className="py-3 pr-4">
                                <span
                                  className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full ${
                                    status === 'verified'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : status === 'rejected'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {status}
                                </span>
                              </td>
                              <td className="py-3 text-right whitespace-nowrap space-x-2">
                                {status !== 'verified' && (
                                  <button
                                    type="button"
                                    onClick={() => updateTutorVerification(t.id, 'verified')}
                                    className="text-xs font-semibold bg-emerald-700 text-white px-2.5 py-1 rounded-lg hover:bg-emerald-800"
                                  >
                                    Verify
                                  </button>
                                )}
                                {status !== 'rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => updateTutorVerification(t.id, 'rejected')}
                                    className="text-xs font-semibold border border-red-200 text-red-700 px-2.5 py-1 rounded-lg hover:bg-red-50"
                                  >
                                    Reject
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  currentPage={tutorsPage}
                  totalItems={filteredTutors.length}
                  perPage={ITEMS_PER_PAGE}
                  onPageChange={setTutorsPage}
                />
              </section>

              {/* Users List (Paginated: 10 per page) */}
              <section
                id="admin-users-section"
                className="bg-white rounded-2xl border border-slate-200 p-6 scroll-mt-20"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Users ({filteredUsers.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      View registered accounts and activate or suspend access.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, email, phone..."
                      className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:border-emerald-600"
                    />
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    >
                      <option value="all">All roles</option>
                      <option value="parent">Parent</option>
                      <option value="student">Student</option>
                      <option value="tutor">Tutor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>

                {paginatedUsers.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No users match your current filter.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Name</th>
                          <th className="py-2.5 pr-4">Phone</th>
                          <th className="py-2.5 pr-4">Role</th>
                          <th className="py-2.5 pr-4">Location</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedUsers.map((u) => {
                          const isActive = u.is_active !== false;
                          return (
                            <tr key={u.id} className="hover:bg-slate-50/70">
                              <td className="py-3 pr-4">
                                <p className="font-semibold text-slate-900">
                                  {u.full_name || 'Unnamed User'}
                                </p>
                                <p className="text-xs text-slate-500">{u.email}</p>
                              </td>
                              <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">
                                {u.phone || '—'}
                              </td>
                              <td className="py-3 pr-4 capitalize font-medium text-slate-700">
                                {u.role}
                              </td>
                              <td className="py-3 pr-4 text-slate-600">
                                {u.location || '—'}
                              </td>
                              <td className="py-3 pr-4">
                                <span
                                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                    isActive
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-red-50 text-red-700'
                                  }`}
                                >
                                  {isActive ? 'Active' : 'Suspended'}
                                </span>
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                {u.id !== user.id && (
                                  <button
                                    type="button"
                                    onClick={() => updateUserActive(u)}
                                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition ${
                                      isActive
                                        ? 'border-red-200 text-red-700 hover:bg-red-50'
                                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                    }`}
                                  >
                                    {isActive ? 'Suspend' : 'Activate'}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  currentPage={usersPage}
                  totalItems={filteredUsers.length}
                  perPage={ITEMS_PER_PAGE}
                  onPageChange={setUsersPage}
                />
              </section>

              {/* Lesson Requests List (Paginated: 10 per page) */}
              <section
                id="admin-bookings-section"
                className="bg-white rounded-2xl border border-slate-200 p-6 scroll-mt-20"
              >
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    Lesson Requests ({bookings.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Recent lesson requests submitted by parents and students.
                  </p>
                </div>

                {paginatedBookings.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No lesson requests yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Subject</th>
                          <th className="py-2.5 pr-4">Level</th>
                          <th className="py-2.5 pr-4">Mode</th>
                          <th className="py-2.5 pr-4">Frequency</th>
                          <th className="py-2.5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/70">
                            <td className="py-3 pr-4 font-semibold text-slate-900">
                              {b.subject || '—'}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {b.student_level || '—'}
                            </td>
                            <td className="py-3 pr-4 capitalize text-slate-600">
                              {b.preferred_mode || '—'}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {b.sessions_per_week ? `${b.sessions_per_week}x/week` : '—'}
                            </td>
                            <td className="py-3 text-right">
                              <span className="text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                                {b.status || 'pending'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  currentPage={bookingsPage}
                  totalItems={bookings.length}
                  perPage={ITEMS_PER_PAGE}
                  onPageChange={setBookingsPage}
                />
              </section>
            </>
          )}
        </main>
      </div>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      {(props) => <AdminConsole {...props} />}
    </ProtectedRoute>
  );
}
