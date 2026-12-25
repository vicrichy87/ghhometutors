import { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import { supabase } from '../../lib/supabaseClient';

const ITEMS_PER_PAGE = 10;
const SUPABASE_BATCH_SIZE = 1000;

async function fetchAllRows(table, orderColumn = 'created_at', ascending = false) {
  let allRows = [];
  let from = 0;

  while (true) {
    const to = from + SUPABASE_BATCH_SIZE - 1;
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderColumn, { ascending })
      .range(from, to);

    if (error) {
      return { data: null, error };
    }

    const batch = data || [];
    allRows = allRows.concat(batch);

    if (batch.length < SUPABASE_BATCH_SIZE) {
      break;
    }

    from += SUPABASE_BATCH_SIZE;
  }

  return { data: allRows, error: null };
}

function Pagination({ currentPage, totalItems, perPage, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  if (totalPages <= 1) return null;

  const start = (currentPage - 1) * perPage + 1;
  const end = Math.min(currentPage * perPage, totalItems);

  // Group pagination buttons into blocks of 10 (e.g. 1–10, 11–20, 21–30)
  const PAGES_PER_GROUP = 10;
  const currentGroup = Math.floor((currentPage - 1) / PAGES_PER_GROUP);
  const groupStartPage = currentGroup * PAGES_PER_GROUP + 1;
  const groupEndPage = Math.min(groupStartPage + PAGES_PER_GROUP - 1, totalPages);
  const visiblePageNumbers = Array.from(
    { length: groupEndPage - groupStartPage + 1 },
    (_, i) => groupStartPage + i
  );

  return (
    <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        Showing <span className="font-semibold text-slate-900">{start}–{end}</span> of{' '}
        <span className="font-semibold text-slate-900">{totalItems}</span>
        <span className="ml-2 text-slate-400">
          (Page <span className="font-semibold text-slate-700">{currentPage}</span> of{' '}
          <span className="font-semibold text-slate-700">{totalPages}</span>)
        </span>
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

        {groupStartPage > 1 && (
          <button
            type="button"
            onClick={() => onPageChange(groupStartPage - 1)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            title={`Go to pages ${Math.max(1, groupStartPage - PAGES_PER_GROUP)}–${groupStartPage - 1}`}
          >
            &laquo; {Math.max(1, groupStartPage - PAGES_PER_GROUP)}–{groupStartPage - 1}
          </button>
        )}

        {visiblePageNumbers.map((page) => (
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

        {groupEndPage < totalPages && (
          <button
            type="button"
            onClick={() => onPageChange(groupEndPage + 1)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            title={`Go to pages ${groupEndPage + 1}–${Math.min(groupEndPage + PAGES_PER_GROUP, totalPages)}`}
          >
            {groupEndPage + 1}–{Math.min(groupEndPage + PAGES_PER_GROUP, totalPages)} &raquo;
          </button>
        )}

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
  const [topTutorPayments, setTopTutorPayments] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [specialRequestSubs, setSpecialRequestSubs] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Filters & pagination state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [usersPage, setUsersPage] = useState(1);

  const [tutorSearch, setTutorSearch] = useState('');
  const [tutorStatusFilter, setTutorStatusFilter] = useState('all');
  const [tutorIdFilter, setTutorIdFilter] = useState('all');
  const [tutorsPage, setTutorsPage] = useState(1);

  const [bookingsPage, setBookingsPage] = useState(1);
  const [topTutorsPage, setTopTutorsPage] = useState(1);
  const [subscriptionsPage, setSubscriptionsPage] = useState(1);
  const [specialRequestSubsPage, setSpecialRequestSubsPage] = useState(1);
  const [specialRequestsPage, setSpecialRequestsPage] = useState(1);
  const [enquiriesPage, setEnquiriesPage] = useState(1);
  // State for viewing tutor ID card modal
  const [viewingIdTutor, setViewingIdTutor] = useState(null);
  const [idCardSignedUrl, setIdCardSignedUrl] = useState('');
  const [loadingIdPhoto, setLoadingIdPhoto] = useState(false);
  const [idPhotoError, setIdPhotoError] = useState('');

  const openIdModal = async (tutor) => {
    setViewingIdTutor(tutor);
    setIdCardSignedUrl('');
    setIdPhotoError('');

    if (!tutor.id_card_url) return;

    setLoadingIdPhoto(true);
    try {
      const { data, error: signErr } = await supabase.storage
        .from('id-cards')
        .createSignedUrl(tutor.id_card_url, 300); // valid for 5 minutes

      if (signErr) throw signErr;
      setIdCardSignedUrl(data?.signedUrl || '');
    } catch (err) {
      setIdPhotoError(err.message || 'Could not load ID card photo.');
    } finally {
      setLoadingIdPhoto(false);
    }
  };

  const closeIdModal = () => {
    setViewingIdTutor(null);
    setIdCardSignedUrl('');
    setIdPhotoError('');
  };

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
        const [
          { data: profileRows, error: pErr },
          { data: tutorRows, error: tErr },
          { data: bookingRows },
          { data: topPaymentRows, error: tpErr },
          { data: subscriptionRows, error: subErr },
          { data: specialSubRows, error: srSubErr },
          { data: enquiryRows },
        ] = await Promise.all([
          fetchAllRows('profiles', 'created_at', false),
          fetchAllRows('tutor_profiles', 'updated_at', false),
          fetchAllRows('booking_requests', 'created_at', false),
          fetchAllRows('top_tutor_payments', 'created_at', false),
          fetchAllRows('monthly_subscriptions', 'created_at', false),
          fetchAllRows('special_request_subscriptions', 'created_at', false),
          fetchAllRows('enquiries', 'created_at', false),
        ]);

        if (pErr) throw pErr;
        if (tErr) throw tErr;
        if (tpErr) throw tpErr;
        if (subErr) throw subErr;
        if (srSubErr) throw srSubErr;

        const profileList = profileRows || [];
        const profileMap = {};
        profileList.forEach((p) => {
          profileMap[p.id] = p;
        });

        const enrichedTutors = (tutorRows || []).map((t) => ({
          ...t,
          profile: profileMap[t.id] || null,
        }));

        const enrichedTopPayments = (topPaymentRows || []).map((tp) => ({
          ...tp,
          profile: profileMap[tp.tutor_id] || null,
        }));

        const enrichedSubscriptions = (subscriptionRows || []).map((sub) => ({
          ...sub,
          profile: profileMap[sub.user_id] || null,
        }));

        const enrichedSpecialRequestSubs = (specialSubRows || []).map((sub) => ({
          ...sub,
          profile: profileMap[sub.user_id] || null,
        }));

        setUsers(profileList);
        setTutors(enrichedTutors);
        setBookings(bookingRows || []);
        setTopTutorPayments(enrichedTopPayments);
        setSubscriptions(enrichedSubscriptions);
        setSpecialRequestSubs(enrichedSpecialRequestSubs);
        setEnquiries(enquiryRows || []);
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
  }, [tutorSearch, tutorStatusFilter, tutorIdFilter]);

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
      if (tutorIdFilter === 'uploaded' && !t.id_card_url) {
        return false;
      }
      if (tutorIdFilter === 'missing' && t.id_card_url) {
        return false;
      }
      if (!q) return true;
      const name = t.profile?.full_name || '';
      const email = t.profile?.email || '';
      const headline = t.headline || '';
      const idNumber = t.id_card_number || '';
      return (
        name.toLowerCase().includes(q) ||
        email.toLowerCase().includes(q) ||
        headline.toLowerCase().includes(q) ||
        idNumber.toLowerCase().includes(q)
      );
    });
  }, [tutors, tutorSearch, tutorStatusFilter, tutorIdFilter]);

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

  const paginatedTopTutorPayments = topTutorPayments.slice(
    (topTutorsPage - 1) * ITEMS_PER_PAGE,
    topTutorsPage * ITEMS_PER_PAGE
  );

  const paginatedSubscriptions = subscriptions.slice(
    (subscriptionsPage - 1) * ITEMS_PER_PAGE,
    subscriptionsPage * ITEMS_PER_PAGE
  );

  const paginatedSpecialRequestSubs = specialRequestSubs.slice(
    (specialRequestSubsPage - 1) * ITEMS_PER_PAGE,
    specialRequestSubsPage * ITEMS_PER_PAGE
  );

  // Separate Parent Special Requests (subject starts with "Special Request:") from general enquiries
  const specialRequests = useMemo(
    () =>
      enquiries.filter((item) =>
        (item.subject || '').toLowerCase().startsWith('special request:')
      ),
    [enquiries]
  );

  const regularEnquiries = useMemo(
    () =>
      enquiries.filter(
        (item) =>
          !(item.subject || '').toLowerCase().startsWith('special request:')
      ),
    [enquiries]
  );

  const paginatedSpecialRequests = specialRequests.slice(
    (specialRequestsPage - 1) * ITEMS_PER_PAGE,
    specialRequestsPage * ITEMS_PER_PAGE
  );

  const paginatedEnquiries = regularEnquiries.slice(
    (enquiriesPage - 1) * ITEMS_PER_PAGE,
    enquiriesPage * ITEMS_PER_PAGE
  );

  const activeTopTutorCount = useMemo(() => {
    const now = new Date();
    return topTutorPayments.filter(
      (tp) => tp.expires_at && new Date(tp.expires_at) > now
    ).length;
  }, [topTutorPayments]);

  const activeSubscriptionsCount = useMemo(() => {
    const now = new Date();
    return subscriptions.filter(
      (sub) => sub.expires_at && new Date(sub.expires_at) > now
    ).length;
  }, [subscriptions]);

  const activeSpecialRequestSubsCount = useMemo(() => {
    const now = new Date();
    return specialRequestSubs.filter(
      (sub) => sub.expires_at && new Date(sub.expires_at) > now
    ).length;
  }, [specialRequestSubs]);

  const updateEnquiryStatus = async (enquiryId, status) => {
    setMessage('');
    setError('');
    const { error: updateErr } = await supabase
      .from('enquiries')
      .update({ status })
      .eq('id', enquiryId);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }

    setEnquiries((prev) =>
      prev.map((item) => (item.id === enquiryId ? { ...item, status } : item))
    );
    setMessage(`Status updated to "${status}".`);
  };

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
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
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
                setTutorIdFilter('all');
                setTutorSearch('');
                setTutorsPage(1);
                scrollToSection('admin-tutors-section');
              }}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-emerald-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-500 uppercase">Tutors</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{tutors.length}</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setTutorStatusFilter('verified');
                setTutorIdFilter('all');
                setTutorSearch('');
                setTutorsPage(1);
                scrollToSection('admin-tutors-section');
              }}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-emerald-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-500 uppercase">Verified</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                {tutors.filter((t) => t.verification_status === 'verified').length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setTopTutorsPage(1);
                scrollToSection('admin-top-tutors-section');
              }}
              className="text-left bg-gradient-to-br from-amber-50 to-white rounded-2xl border border-amber-300 p-5 hover:border-amber-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-amber-800 uppercase">Top Tutors</p>
              <p className="text-2xl font-extrabold text-amber-950 mt-1">
                {activeTopTutorCount}
              </p>
              <p className="text-[11px] text-amber-700 mt-0.5">
                {topTutorPayments.length} total paid
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSubscriptionsPage(1);
                scrollToSection('admin-subscriptions-section');
              }}
              className="text-left bg-gradient-to-br from-emerald-50 to-white rounded-2xl border border-emerald-300 p-5 hover:border-emerald-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-emerald-800 uppercase">Subscriptions</p>
              <p className="text-2xl font-extrabold text-emerald-950 mt-1">
                {activeSubscriptionsCount}
              </p>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                {subscriptions.length} total paid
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
              <p className="text-xs font-semibold text-slate-500 uppercase">Requests</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{bookings.length}</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setEnquiriesPage(1);
                scrollToSection('admin-enquiries-section');
              }}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-emerald-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-500 uppercase">Enquiries</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {regularEnquiries.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSpecialRequestSubsPage(1);
                scrollToSection('admin-special-request-subs-section');
              }}
              className="text-left bg-gradient-to-br from-indigo-50 to-white rounded-2xl border border-indigo-300 p-5 hover:border-indigo-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-indigo-800 uppercase">SR Pass Subs</p>
              <p className="text-2xl font-extrabold text-indigo-950 mt-1">
                {activeSpecialRequestSubsCount}
              </p>
              <p className="text-[11px] text-indigo-700 mt-0.5">
                {specialRequestSubs.length} total paid
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSpecialRequestsPage(1);
                scrollToSection('admin-special-requests-section');
              }}
              className="text-left bg-gradient-to-br from-sky-50 to-white rounded-2xl border border-sky-300 p-5 hover:border-sky-500 hover:shadow-md transition cursor-pointer"
            >
              <p className="text-xs font-semibold text-sky-800 uppercase">Special Requests</p>
              <p className="text-2xl font-extrabold text-sky-950 mt-1">
                {specialRequests.length}
              </p>
              <p className="text-[11px] text-sky-700 mt-0.5">
                {specialRequests.filter((r) => r.status !== 'resolved').length} open
              </p>
            </button>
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
                      Review uploaded ID cards, approve or reject tutors before showing the Verified badge.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={tutorSearch}
                      onChange={(e) => setTutorSearch(e.target.value)}
                      placeholder="Search tutor or ID..."
                      className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:border-emerald-600"
                    />
                    <select
                      value={tutorStatusFilter}
                      onChange={(e) => setTutorStatusFilter(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    >
                      <option value="all">All statuses</option>
                      <option value="pending">Pending Review</option>
                      <option value="unverified">Unverified</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <select
                      value={tutorIdFilter}
                      onChange={(e) => setTutorIdFilter(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    >
                      <option value="all">All ID cards</option>
                      <option value="uploaded">ID Uploaded</option>
                      <option value="missing">No ID Uploaded</option>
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
                          <th className="py-2.5 pr-4">ID Details</th>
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
                                  {t.profile?.email || '—'}
                                </p>
                              </td>
                              <td className="py-3 pr-4 text-slate-700">
                                {t.headline || '—'}
                              </td>
                              <td className="py-3 pr-4">
                                {t.id_card_type || t.id_card_number || t.id_card_url ? (
                                  <div className="space-y-0.5">
                                    <p className="text-xs font-semibold text-slate-800">
                                      {t.id_card_type || 'ID Card'}
                                    </p>
                                    <p className="text-[11px] font-mono text-slate-500">
                                      {t.id_card_number || 'No number'}
                                    </p>
                                    {t.id_card_url ? (
                                      <button
                                        type="button"
                                        onClick={() => openIdModal(t)}
                                        className="text-[11px] font-semibold text-emerald-700 hover:underline mt-0.5"
                                      >
                                        View ID Photo &rarr;
                                      </button>
                                    ) : (
                                      <span className="text-[11px] text-amber-600">
                                        No photo uploaded
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-slate-400">Not submitted</span>
                                )}
                              </td>
                              <td className="py-3 pr-4">
                                <span
                                  className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full ${
                                    status === 'verified'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : status === 'pending'
                                      ? 'bg-amber-50 text-amber-700'
                                      : status === 'rejected'
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {status}
                                </span>
                              </td>
                              <td className="py-3 text-right whitespace-nowrap space-x-2">
                                {t.id_card_url && (
                                  <button
                                    type="button"
                                    onClick={() => openIdModal(t)}
                                    className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                                  >
                                    View ID
                                  </button>
                                )}
                                {status !== 'verified' && (
                                  <button
                                    type="button"
                                    onClick={() => updateTutorVerification(t.id, 'verified')}
                                    className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                                  >
                                    Verify
                                  </button>
                                )}
                                {status !== 'rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => updateTutorVerification(t.id, 'rejected')}
                                    className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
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

              {/* Top Tutor Paid Badge Payments (Paginated: 10 per page) */}
              <section
                id="admin-top-tutors-section"
                className="bg-white rounded-2xl border border-amber-200 p-6 scroll-mt-20"
              >
                <div className="mb-5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      Top Tutor Badge Payments ({topTutorPayments.length})
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 text-amber-900 border border-amber-300 px-2 py-0.5 text-[11px] font-bold">
                      ★ Paid
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tutors who paid GH₵50/month for the Top Tutor badge, with payment and expiry dates.
                  </p>
                </div>

                {paginatedTopTutorPayments.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No Top Tutor badge payments yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Tutor</th>
                          <th className="py-2.5 pr-4">Amount</th>
                          <th className="py-2.5 pr-4">Payment Date</th>
                          <th className="py-2.5 pr-4">Expires On</th>
                          <th className="py-2.5 pr-4">Reference</th>
                          <th className="py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedTopTutorPayments.map((tp) => {
                          const isActive =
                            tp.expires_at && new Date(tp.expires_at) > new Date();
                          const paidDate = tp.starts_at || tp.created_at;
                          return (
                            <tr key={tp.id} className="hover:bg-amber-50/30">
                              <td className="py-3 pr-4">
                                <p className="font-semibold text-slate-900">
                                  {tp.profile?.full_name || 'Unnamed Tutor'}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {tp.profile?.email || '—'}
                                </p>
                              </td>
                              <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                                GH₵{Number(tp.amount_ghs || 50).toFixed(0)}
                              </td>
                              <td className="py-3 pr-4 text-slate-700 whitespace-nowrap">
                                {paidDate
                                  ? new Date(paidDate).toLocaleDateString('en-GB', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '—'}
                              </td>
                              <td className="py-3 pr-4 text-slate-700 whitespace-nowrap">
                                {tp.expires_at
                                  ? new Date(tp.expires_at).toLocaleDateString('en-GB', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '—'}
                              </td>
                              <td className="py-3 pr-4 text-xs font-mono text-slate-500">
                                {tp.paystack_reference || '—'}
                              </td>
                              <td className="py-3">
                                <span
                                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                    isActive
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {isActive ? 'Active' : 'Expired'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  currentPage={topTutorsPage}
                  totalItems={topTutorPayments.length}
                  perPage={ITEMS_PER_PAGE}
                  onPageChange={setTopTutorsPage}
                />
              </section>

              {/* Monthly Unlimited Access Subscriptions (Paginated: 10 per page) */}
              <section
                id="admin-subscriptions-section"
                className="bg-white rounded-2xl border border-emerald-200 p-6 scroll-mt-20"
              >
                <div className="mb-5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      Monthly Subscriptions ({subscriptions.length})
                    </h2>
                    <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold">
                      GH₵250/mo
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Parents, students, and users with Unlimited Access subscriptions, including start and expiry dates.
                  </p>
                </div>

                {paginatedSubscriptions.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No monthly subscriptions yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Subscriber</th>
                          <th className="py-2.5 pr-4">Role</th>
                          <th className="py-2.5 pr-4">Amount</th>
                          <th className="py-2.5 pr-4">Start Date</th>
                          <th className="py-2.5 pr-4">Expires On</th>
                          <th className="py-2.5 pr-4">Reference</th>
                          <th className="py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedSubscriptions.map((sub) => {
                          const isActive =
                            sub.expires_at && new Date(sub.expires_at) > new Date();
                          const startDate = sub.starts_at || sub.created_at;
                          return (
                            <tr key={sub.id} className="hover:bg-emerald-50/30">
                              <td className="py-3 pr-4">
                                <p className="font-semibold text-slate-900">
                                  {sub.profile?.full_name || 'Unnamed User'}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {sub.profile?.email || '—'}
                                </p>
                              </td>
                              <td className="py-3 pr-4 capitalize text-slate-700">
                                {sub.profile?.role || '—'}
                              </td>
                              <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                                GH₵{Number(sub.amount_ghs || 250).toFixed(0)}
                              </td>
                              <td className="py-3 pr-4 text-slate-700 whitespace-nowrap">
                                {startDate
                                  ? new Date(startDate).toLocaleDateString('en-GB', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '—'}
                              </td>
                              <td className="py-3 pr-4 text-slate-700 whitespace-nowrap">
                                {sub.expires_at
                                  ? new Date(sub.expires_at).toLocaleDateString('en-GB', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '—'}
                              </td>
                              <td className="py-3 pr-4 text-xs font-mono text-slate-500">
                                {sub.paystack_reference || '—'}
                              </td>
                              <td className="py-3">
                                <span
                                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                    isActive
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {isActive ? 'Active' : 'Expired'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  currentPage={subscriptionsPage}
                  totalItems={subscriptions.length}
                  perPage={ITEMS_PER_PAGE}
                  onPageChange={setSubscriptionsPage}
                />
              </section>

              {/* Special Request Monthly Pass Subscribers (Paginated: 10 per page) */}
              <section
                id="admin-special-request-subs-section"
                className="bg-white rounded-2xl border border-indigo-200 p-6 scroll-mt-20"
              >
                <div className="mb-5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      Special Request Pass Subscribers ({specialRequestSubs.length})
                    </h2>
                    <span className="inline-flex items-center rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold">
                      GH₵100/mo
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Parents who subscribed to the GH₵100/month unlimited Special Request Pass, with start and expiry dates.
                  </p>
                </div>

                {paginatedSpecialRequestSubs.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No Special Request Pass subscribers yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Subscriber</th>
                          <th className="py-2.5 pr-4">Role</th>
                          <th className="py-2.5 pr-4">Amount</th>
                          <th className="py-2.5 pr-4">Start Date</th>
                          <th className="py-2.5 pr-4">Expires On</th>
                          <th className="py-2.5 pr-4">Reference</th>
                          <th className="py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedSpecialRequestSubs.map((sub) => {
                          const isActive =
                            sub.expires_at && new Date(sub.expires_at) > new Date();
                          const startDate = sub.starts_at || sub.created_at;
                          return (
                            <tr key={sub.id} className="hover:bg-indigo-50/30">
                              <td className="py-3 pr-4">
                                <p className="font-semibold text-slate-900">
                                  {sub.profile?.full_name || 'Unnamed User'}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {sub.profile?.email || '—'}
                                </p>
                              </td>
                              <td className="py-3 pr-4 capitalize text-slate-700">
                                {sub.profile?.role || '—'}
                              </td>
                              <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                                GH₵{Number(sub.amount_ghs || 100).toFixed(0)}
                              </td>
                              <td className="py-3 pr-4 text-slate-700 whitespace-nowrap">
                                {startDate
                                  ? new Date(startDate).toLocaleDateString('en-GB', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '—'}
                              </td>
                              <td className="py-3 pr-4 text-slate-700 whitespace-nowrap">
                                {sub.expires_at
                                  ? new Date(sub.expires_at).toLocaleDateString('en-GB', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '—'}
                              </td>
                              <td className="py-3 pr-4 text-xs font-mono text-slate-500">
                                {sub.paystack_reference || '—'}
                              </td>
                              <td className="py-3">
                                <span
                                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                    isActive
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {isActive ? 'Active' : 'Expired'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  currentPage={specialRequestSubsPage}
                  totalItems={specialRequestSubs.length}
                  perPage={ITEMS_PER_PAGE}
                  onPageChange={setSpecialRequestSubsPage}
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
                      Manage all registered parents, students, tutors, and admins.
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
                          <th className="py-2.5 pr-4">User</th>
                          <th className="py-2.5 pr-4">Role</th>
                          <th className="py-2.5 pr-4">Phone</th>
                          <th className="py-2.5 pr-4">Location</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Actions</th>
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
                              <td className="py-3 pr-4 capitalize text-slate-700">
                                {u.role}
                              </td>
                              <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">
                                {u.phone || '—'}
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
                              <td className="py-3 text-right whitespace-nowrap space-x-2">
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

              {/* Lesson Requests Summary (Paginated: 10 per page) */}
              <section
                id="admin-bookings-section"
                className="bg-white rounded-2xl border border-slate-200 p-6 scroll-mt-20"
              >
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    Lesson Requests ({bookings.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Overview of all lesson requests submitted on the platform.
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
                          <th className="py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/70">
                            <td className="py-3 pr-4 font-semibold text-slate-900">
                              {b.subject}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {b.student_level}
                            </td>
                            <td className="py-3 pr-4 capitalize text-slate-600">
                              {b.preferred_mode}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {b.sessions_per_week}x/week
                            </td>
                            <td className="py-3 capitalize font-semibold text-emerald-700">
                              {b.status}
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

              {/* Parent Special Requests (Paginated: 10 per page) */}
              <section
                id="admin-special-requests-section"
                className="bg-white rounded-2xl border border-sky-200 p-6 scroll-mt-20"
              >
                <div className="mb-5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      Parent Special Requests ({specialRequests.length})
                    </h2>
                    <span className="inline-flex items-center rounded-full bg-sky-100 text-sky-800 border border-sky-200 px-2 py-0.5 text-[11px] font-bold">
                      Custom Tutor Match
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Custom tutor and subject requests submitted by parents from their dashboard.
                  </p>
                </div>

                {paginatedSpecialRequests.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No special requests from parents yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Parent</th>
                          <th className="py-2.5 pr-4">Request</th>
                          <th className="py-2.5 pr-4">Details</th>
                          <th className="py-2.5 pr-4">Date</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedSpecialRequests.map((item) => (
                          <tr key={item.id} className="hover:bg-sky-50/30">
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-slate-900">
                                {item.full_name}
                              </p>
                              <p className="text-xs text-slate-500">{item.email}</p>
                              {item.phone && (
                                <p className="text-xs text-slate-500">{item.phone}</p>
                              )}
                            </td>
                            <td className="py-3 pr-4 font-semibold text-sky-900">
                              {(item.subject || '').replace(/^Special Request:\s*/i, '') || '—'}
                            </td>
                            <td className="py-3 pr-4 max-w-sm">
                              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                                {item.message}
                              </p>
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">
                              {item.created_at
                                ? new Date(item.created_at).toLocaleDateString('en-GB', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full ${
                                  item.status === 'resolved'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {item.status}
                              </span>
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              {item.status !== 'resolved' ? (
                                <button
                                  type="button"
                                  onClick={() => updateEnquiryStatus(item.id, 'resolved')}
                                  className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                                >
                                  Mark Resolved
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => updateEnquiryStatus(item.id, 'open')}
                                  className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                                >
                                  Reopen
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  currentPage={specialRequestsPage}
                  totalItems={specialRequests.length}
                  perPage={ITEMS_PER_PAGE}
                  onPageChange={setSpecialRequestsPage}
                />
              </section>

              {/* Enquiries & Complaints (Paginated: 10 per page) */}
              <section
                id="admin-enquiries-section"
                className="bg-white rounded-2xl border border-slate-200 p-6 scroll-mt-20"
              >
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    Enquiries &amp; Complaints ({regularEnquiries.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Messages submitted by visitors from the home page contact form.
                  </p>
                </div>

                {paginatedEnquiries.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No enquiries or complaints yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Sender</th>
                          <th className="py-2.5 pr-4">Type</th>
                          <th className="py-2.5 pr-4">Message</th>
                          <th className="py-2.5 pr-4">Date</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedEnquiries.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-slate-900">
                                {item.full_name}
                              </p>
                              <p className="text-xs text-slate-500">{item.email}</p>
                              {item.phone && (
                                <p className="text-xs text-slate-500">{item.phone}</p>
                              )}
                            </td>
                            <td className="py-3 pr-4 whitespace-nowrap">
                              <span
                                className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full ${
                                  item.type === 'complaint'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-sky-50 text-sky-700'
                                }`}
                              >
                                {item.type}
                              </span>
                            </td>
                            <td className="py-3 pr-4 max-w-xs">
                              {item.subject && (
                                <p className="font-semibold text-slate-800 text-xs mb-0.5">
                                  {item.subject}
                                </p>
                              )}
                              <p className="text-xs text-slate-600 whitespace-pre-line">
                                {item.message}
                              </p>
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">
                              {item.created_at
                                ? new Date(item.created_at).toLocaleDateString('en-GB', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full ${
                                  item.status === 'resolved'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {item.status}
                              </span>
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              {item.status !== 'resolved' ? (
                                <button
                                  type="button"
                                  onClick={() => updateEnquiryStatus(item.id, 'resolved')}
                                  className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                                >
                                  Mark Resolved
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => updateEnquiryStatus(item.id, 'open')}
                                  className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                                >
                                  Reopen
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  currentPage={enquiriesPage}
                  totalItems={regularEnquiries.length}
                  perPage={ITEMS_PER_PAGE}
                  onPageChange={setEnquiriesPage}
                />
              </section>
            </>
          )}
        </main>

        {/* View Tutor ID Card Modal */}
        {viewingIdTutor && (
          <div
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
            onClick={closeIdModal}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    ID Verification — {viewingIdTutor.profile?.full_name || 'Tutor'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {viewingIdTutor.profile?.email || ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeIdModal}
                  className="text-slate-400 hover:text-slate-700 text-xl leading-none font-bold px-1"
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <p className="text-slate-500 font-medium">ID Card Type</p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {viewingIdTutor.id_card_type || 'Not provided'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">ID Card Number</p>
                  <p className="font-bold text-slate-900 font-mono mt-0.5">
                    {viewingIdTutor.id_card_number || 'Not provided'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 min-h-[200px] flex items-center justify-center overflow-hidden p-2">
                {loadingIdPhoto ? (
                  <p className="text-xs text-slate-500">Loading ID card photo...</p>
                ) : idPhotoError ? (
                  <p className="text-xs text-red-600 text-center px-4">{idPhotoError}</p>
                ) : idCardSignedUrl ? (
                  <img
                    src={idCardSignedUrl}
                    alt="Tutor ID Card"
                    className="max-h-72 w-auto rounded-lg object-contain"
                  />
                ) : (
                  <p className="text-xs text-slate-500">No ID card photo uploaded.</p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold capitalize text-slate-600">
                  Current Status:{' '}
                  <span className="text-slate-900">
                    {viewingIdTutor.verification_status || 'unverified'}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeIdModal}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateTutorVerification(viewingIdTutor.id, 'rejected');
                      closeIdModal();
                    }}
                    className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateTutorVerification(viewingIdTutor.id, 'verified');
                      closeIdModal();
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                  >
                    Verify Tutor
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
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
