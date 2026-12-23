import { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabaseClient';

const GHANA_CITIES = [
  'Accra',
  'Tema',
  'Kumasi',
  'Takoradi',
  'Sekondi',
  'Cape Coast',
  'Tamale',
  'Sunyani',
  'Koforidua',
  'Ho',
  'Techiman',
  'Obuasi',
  'Bolgatanga',
  'Wa',
  'Kasoa',
  'Ashaiman',
  'Madina',
  'Spintex',
  'East Legon',
  'Cantonments',
  'Airport Residential',
  'Other',
];

export default function TutorsDirectory() {
  const router = useRouter();
  const [tutors, setTutors] = useState([]);
  const [ratingStatsById, setRatingStatsById] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionUser, setSessionUser] = useState(null);
  const [userRole, setUserRole] = useState(null);

  const [subjectFilter, setSubjectFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const TUTORS_PER_PAGE = 10;

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user || null;
      if (!active) return;
      setSessionUser(user);

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();
        if (active && profile?.role) {
          setUserRole(profile.role);
        }
      }
    }

    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSessionUser(session?.user || null);
      if (!session?.user) setUserRole(null);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSessionUser(null);
    setUserRole(null);
  };

  const dashboardHref =
    userRole === 'admin'
      ? '/dashboard/admin'
      : userRole === 'tutor'
      ? '/dashboard/tutor'
      : userRole === 'parent'
      ? '/dashboard/parent'
      : '/dashboard/student';

  useEffect(() => {
    if (!router.isReady) return;
    if (typeof router.query.subject === 'string') {
      setSubjectFilter(router.query.subject);
    }
    if (typeof router.query.location === 'string') {
      setLocationFilter(router.query.location);
    }
  }, [router.isReady, router.query.subject, router.query.location]);

  useEffect(() => {
    let active = true;

    async function loadTutors() {
      setLoading(true);
      setError('');

      const { data, error: fetchError } = await supabase
        .from('public_tutor_directory')
        .select('*')
        .order('is_top_tutor', { ascending: false })
        .order('rating_avg', { ascending: false })
        .order('review_count', { ascending: false });

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
      } else {
        const list = data || [];
        setTutors(list);

        // Fetch live ratings from tutor_reviews and compute average per tutor
        const tutorIds = list.map((t) => t.id).filter(Boolean);
        if (tutorIds.length > 0) {
          const { data: reviewRows } = await supabase
            .from('tutor_reviews')
            .select('tutor_id, rating')
            .in('tutor_id', tutorIds);

          if (!active) return;

          const statsMap = {};
          (reviewRows || []).forEach((r) => {
            if (!statsMap[r.tutor_id]) {
              statsMap[r.tutor_id] = { total: 0, count: 0 };
            }
            statsMap[r.tutor_id].total += Number(r.rating) || 0;
            statsMap[r.tutor_id].count += 1;
          });
          setRatingStatsById(statsMap);
        }
      }
      setLoading(false);
    }

    loadTutors();
    return () => {
      active = false;
    };
  }, []);

  const filteredTutors = useMemo(() => {
    const subj = subjectFilter.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();
    const now = Date.now();

    const isTopTutor = (t) =>
      Boolean(
        t.is_top_tutor ||
          (t.top_tutor_expires_at &&
            new Date(t.top_tutor_expires_at).getTime() > now)
      );

    return tutors
      .filter((tutor) => {
        if (verifiedOnly && tutor.verification_status !== 'verified') {
          return false;
        }

        if (modeFilter !== 'all') {
          if (modeFilter === 'online' && !['online', 'both'].includes(tutor.mode)) {
            return false;
          }
          if (modeFilter === 'in-person' && !['in-person', 'both'].includes(tutor.mode)) {
            return false;
          }
        }

        if (loc) {
          const tutorLoc = (tutor.location || '').toLowerCase();
          if (!tutorLoc.includes(loc)) return false;
        }

        if (subj) {
          const subjectsMatch = (tutor.subjects || []).some((s) =>
            s.toLowerCase().includes(subj)
          );
          const headlineMatch = (tutor.headline || '').toLowerCase().includes(subj);
          const levelsMatch = (tutor.levels || []).some((l) =>
            l.toLowerCase().includes(subj)
          );
          if (!subjectsMatch && !headlineMatch && !levelsMatch) return false;
        }

        return true;
      })
      .sort((a, b) => {
        // Active Top Tutors always appear first
        const aTop = isTopTutor(a) ? 1 : 0;
        const bTop = isTopTutor(b) ? 1 : 0;
        if (aTop !== bTop) return bTop - aTop;
        return 0;
      });
  }, [tutors, subjectFilter, locationFilter, modeFilter, verifiedOnly]);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [subjectFilter, locationFilter, modeFilter, verifiedOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredTutors.length / TUTORS_PER_PAGE));
  const startIndex = (currentPage - 1) * TUTORS_PER_PAGE;
  const paginatedTutors = filteredTutors.slice(startIndex, startIndex + TUTORS_PER_PAGE);

  // Group pagination buttons into blocks of 10 (e.g. 1–10, 11–20, 21–30)
  const PAGES_PER_GROUP = 10;
  const currentGroup = Math.floor((currentPage - 1) / PAGES_PER_GROUP);
  const groupStartPage = currentGroup * PAGES_PER_GROUP + 1;
  const groupEndPage = Math.min(groupStartPage + PAGES_PER_GROUP - 1, totalPages);
  const visiblePageNumbers = Array.from(
    { length: groupEndPage - groupStartPage + 1 },
    (_, i) => groupStartPage + i
  );

  const goToPage = (page) => {
    const next = Math.min(Math.max(1, page), totalPages);
    setCurrentPage(next);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <Head>
        <title>Browse Tutors | GH Home Tutors</title>
        <meta
          name="description"
          content="Search verified home and online tutors across Ghana by subject, neighborhood, teaching mode, and rate."
        />
      </Head>

      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-[#FAF9F6]/90 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <img src="/logo.png" alt="GH Home Tutors" className="h-8 w-auto" />
              <span className="font-bold text-slate-900">
                GH Home <span className="text-emerald-700">Tutors</span>
              </span>
            </Link>

            <div className="flex items-center gap-3 text-sm">
              {sessionUser ? (
                <>
                  <Link
                    href={dashboardHref}
                    className="rounded-full bg-slate-900 text-white px-4 py-2 font-semibold hover:bg-emerald-800 transition"
                  >
                    My Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-full bg-slate-900 text-white px-4 py-2 font-semibold hover:bg-emerald-800 transition"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Find a Tutor in Ghana
            </h1>
            <p className="text-slate-600 mt-1">
              Filter by subject, neighborhood, lesson format, or verification status.
            </p>
          </div>

          {/* Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 shadow-sm">
            <input
              type="text"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              placeholder="Subject or level (e.g. Maths, SHS)"
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
            />
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
            >
              <option value="">All cities</option>
              {GHANA_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
            >
              <option value="all">All formats</option>
              <option value="in-person">In-person / Home</option>
              <option value="online">Online</option>
            </select>
            <label className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="rounded border-slate-300 text-emerald-700"
              />
              Verified only
            </label>
            <button
              type="button"
              onClick={() => {
                setSubjectFilter('');
                setLocationFilter('');
                setModeFilter('all');
                setVerifiedOnly(false);
                router.replace('/tutors', undefined, { shallow: true });
              }}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Reset Filters
            </button>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse"
                />
              ))}
            </div>
          ) : filteredTutors.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <h2 className="text-lg font-bold text-slate-900">
                No tutors match your filters
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Try clearing your location or subject filter to see all published educators.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-4 text-sm text-slate-600">
                Showing{' '}
                <span className="font-semibold text-slate-900">
                  {startIndex + 1}–{Math.min(startIndex + TUTORS_PER_PAGE, filteredTutors.length)}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-slate-900">{filteredTutors.length}</span>{' '}
                tutors
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedTutors.map((tutor) => {
                  const stats = ratingStatsById[tutor.id];
                  const avgRating =
                    stats && stats.count > 0
                      ? (stats.total / stats.count).toFixed(1)
                      : null;
                  const isTop = Boolean(
                    tutor.is_top_tutor ||
                      (tutor.top_tutor_expires_at &&
                        new Date(tutor.top_tutor_expires_at).getTime() > Date.now())
                  );

                  return (
                    <Link
                      key={tutor.id}
                      href={`/tutors/${tutor.id}`}
                      className={`group rounded-2xl border p-6 flex flex-col justify-between hover:shadow-lg transition-all ${
                        isTop
                          ? 'bg-gradient-to-br from-amber-50/60 via-white to-white border-amber-300 hover:border-amber-500 ring-1 ring-amber-200/60'
                          : 'bg-white border-slate-200 hover:border-emerald-500'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition">
                                {tutor.full_name}
                              </h2>
                              {isTop && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 text-amber-950 border border-amber-400 px-2 py-0.5 text-[11px] font-bold">
                                  ★ Top Tutor
                                </span>
                              )}
                              {tutor.verification_status === 'verified' && (
                                <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold">
                                  Verified
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {tutor.location || 'Ghana'} • {tutor.years_experience} yrs exp.
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-sm font-extrabold text-slate-900">
                              {tutor.hourly_rate_ghs != null
                                ? `GHS ${Number(tutor.hourly_rate_ghs).toFixed(0)}/month`
                                : 'Rate on request'}
                            </div>
                            <div className="text-xs text-amber-600 font-medium">
                              {avgRating
                                ? `★ ${avgRating} / 5 (${stats.count})`
                                : 'No ratings yet'}
                            </div>
                          </div>
                        </div>

                        {tutor.headline && (
                          <p className="mt-4 text-sm font-semibold text-slate-800">
                            {tutor.headline}
                          </p>
                        )}

                        {tutor.bio && (
                          <p className="mt-1.5 text-sm text-slate-600 line-clamp-3">
                            {tutor.bio}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {(tutor.subjects || []).slice(0, 4).map((subj) => (
                            <span
                              key={subj}
                              className="rounded-lg bg-slate-100 text-slate-700 px-2.5 py-1 text-xs font-medium"
                            >
                              {subj}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                        <span className="capitalize text-slate-500">
                          {tutor.mode === 'both' ? 'In-person & Online' : tutor.mode}
                        </span>
                        <span className="text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                          View profile &amp; book &rarr;
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex flex-col items-center gap-3">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      &larr; Previous
                    </button>

                    {groupStartPage > 1 && (
                      <button
                        type="button"
                        onClick={() => goToPage(groupStartPage - 1)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                        title={`Go to pages ${Math.max(1, groupStartPage - PAGES_PER_GROUP)}–${groupStartPage - 1}`}
                      >
                        &laquo; {Math.max(1, groupStartPage - PAGES_PER_GROUP)}–{groupStartPage - 1}
                      </button>
                    )}

                    {visiblePageNumbers.map((page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => goToPage(page)}
                        className={`h-9 min-w-[2.25rem] rounded-xl px-3 text-sm font-semibold transition ${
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
                        onClick={() => goToPage(groupEndPage + 1)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                        title={`Go to pages ${groupEndPage + 1}–${Math.min(groupEndPage + PAGES_PER_GROUP, totalPages)}`}
                      >
                        {groupEndPage + 1}–{Math.min(groupEndPage + PAGES_PER_GROUP, totalPages)} &raquo;
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      Next &rarr;
                    </button>
                  </div>

                  <p className="text-xs text-slate-500">
                    Page <span className="font-semibold text-slate-900">{currentPage}</span> of{' '}
                    <span className="font-semibold text-slate-900">{totalPages}</span>
                  </p>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
}
