import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabaseClient';

export default function TutorDetailPage() {
  const router = useRouter();
  const { id } = router.query;

  const [tutor, setTutor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [sessionUser, setSessionUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [managedStudents, setManagedStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [subject, setSubject] = useState('');
  const [studentLevel, setStudentLevel] = useState('JHS');
  const [preferredMode, setPreferredMode] = useState('in-person');
  const [sessionsPerWeek, setSessionsPerWeek] = useState(2);
  const [preferredSchedule, setPreferredSchedule] = useState('');
  const [managedStudentId, setManagedStudentId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function loadPage() {
      setLoading(true);

      const [{ data: tutorData }, { data: reviewData }, { data: sessionData }] =
        await Promise.all([
          supabase
            .from('public_tutor_directory')
            .select('*')
            .eq('id', id)
            .single(),
          supabase
            .from('reviews')
            .select('id, rating, comment, created_at')
            .eq('tutor_id', id)
            .order('created_at', { ascending: false })
            .limit(10),
          supabase.auth.getSession(),
        ]);

      if (!active) return;

      setTutor(tutorData || null);
      setReviews(reviewData || []);

      if (tutorData?.subjects?.length) {
        setSubject(tutorData.subjects[0]);
      }
      if (tutorData?.levels?.length) {
        setStudentLevel(tutorData.levels[0]);
      }
      if (tutorData?.mode === 'online') {
        setPreferredMode('online');
      }

      const user = sessionData?.session?.user || null;
      setSessionUser(user);

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (!active) return;
        setUserProfile(profile || null);

        if (profile?.role === 'parent') {
          const { data: kids } = await supabase
            .from('students_managed')
            .select('*')
            .eq('parent_id', user.id);
          if (active) setManagedStudents(kids || []);
        }
      }

      setLoading(false);
    }

    loadPage();
    return () => {
      active = false;
    };
  }, [id]);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (!sessionUser) {
      router.push(`/login`);
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.from('booking_requests').insert({
      requester_id: sessionUser.id,
      tutor_id: tutor.id,
      managed_student_id: managedStudentId || null,
      subject: subject.trim(),
      student_level: studentLevel.trim(),
      preferred_mode: preferredMode,
      sessions_per_week: Number(sessionsPerWeek) || 2,
      proposed_rate_ghs: tutor.hourly_rate_ghs ?? null,
      preferred_schedule: preferredSchedule.trim() || null,
      message: message.trim() || null,
      status: 'pending',
    });

    setSubmitting(false);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
    } else {
      setFeedback({
        type: 'success',
        text: 'Lesson request sent. Track its status inside your dashboard.',
      });
      setMessage('');
    }
  };

  const dashboardHref =
    userProfile?.role === 'tutor'
      ? '/dashboard/tutor'
      : userProfile?.role === 'parent'
      ? '/dashboard/parent'
      : '/dashboard/student';

  return (
    <>
      <Head>
        <title>
          {tutor ? `${tutor.full_name} | GH Home Tutors` : 'Tutor Profile | GH Home Tutors'}
        </title>
      </Head>

      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link href="/tutors" className="text-sm font-semibold text-slate-700 hover:text-slate-900">
              &larr; Back to Tutors
            </Link>
            <div className="flex items-center gap-3 text-sm">
              {sessionUser ? (
                <Link
                  href={dashboardHref}
                  className="rounded-lg bg-slate-900 text-white px-4 py-2 font-semibold"
                >
                  My Dashboard
                </Link>
              ) : (
                <Link
                  href="/register"
                  className="rounded-lg bg-emerald-700 text-white px-4 py-2 font-semibold"
                >
                  Create Account to Book
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          {loading ? (
            <div className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ) : !tutor ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <h1 className="text-xl font-bold">Tutor not found</h1>
              <p className="text-sm text-slate-500 mt-1">
                This profile may be unpublished or no longer available.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Profile & Reviews */}
              <section className="lg:col-span-7 space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-extrabold text-slate-900">
                          {tutor.full_name}
                        </h1>
                        {tutor.verification_status === 'verified' && (
                          <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold">
                            Verified
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mt-1">
                        {tutor.location || 'Ghana'} • {tutor.years_experience} years experience •{' '}
                        <span className="capitalize">{tutor.mode}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-extrabold text-emerald-800">
                        {tutor.hourly_rate_ghs != null
                          ? `GHS ${Number(tutor.hourly_rate_ghs).toFixed(0)}/hr`
                          : 'Rate on request'}
                      </div>
                      <div className="text-xs text-amber-600 font-semibold">
                        ★ {Number(tutor.rating_avg || 0).toFixed(1)} ({tutor.review_count || 0} reviews)
                      </div>
                    </div>
                  </div>

                  {tutor.headline && (
                    <h2 className="mt-5 text-base font-bold text-slate-800">
                      {tutor.headline}
                    </h2>
                  )}
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {tutor.bio || 'No bio provided yet.'}
                  </p>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Subjects</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {(tutor.subjects || []).map((s) => (
                          <span key={s} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Levels</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {(tutor.levels || []).map((l) => (
                          <span key={l} className="rounded-lg bg-emerald-50 text-emerald-800 px-2.5 py-1 text-xs font-medium">
                            {l}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {tutor.availability_notes && (
                    <div className="mt-6 pt-4 border-t border-slate-100 text-sm text-slate-600">
                      <span className="font-semibold text-slate-900">Availability: </span>
                      {tutor.availability_notes}
                    </div>
                  )}
                </div>

                {/* Reviews */}
                <div className="bg-white rounded-2xl border border-slate-200 p-7">
                  <h2 className="text-lg font-bold text-slate-900 mb-4">
                    Recent Reviews ({reviews.length})
                  </h2>
                  {reviews.length === 0 ? (
                    <p className="text-sm text-slate-500">No reviews yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
                          <div className="text-sm font-semibold text-amber-600">
                            {'★'.repeat(rev.rating)}
                            <span className="text-slate-300">{'★'.repeat(5 - rev.rating)}</span>
                          </div>
                          {rev.comment && (
                            <p className="text-sm text-slate-700 mt-1">{rev.comment}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Booking Request Card */}
              <aside className="lg:col-span-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-7 sticky top-24 shadow-sm">
                  <h2 className="text-xl font-bold text-slate-900">Request Lessons</h2>
                  <p className="text-sm text-slate-500 mt-1 mb-5">
                    Send a booking request directly to {tutor.full_name}.
                  </p>

                  {feedback.text && (
                    <div
                      className={`mb-4 p-3.5 rounded-xl text-sm border ${
                        feedback.type === 'error'
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}

                  <form onSubmit={handleRequestSubmit} className="space-y-3.5">
                    {userProfile?.role === 'parent' && managedStudents.length > 0 && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Learner (optional)
                        </label>
                        <select
                          value={managedStudentId}
                          onChange={(e) => setManagedStudentId(e.target.value)}
                          className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
                        >
                          <option value="">General household request</option>
                          {managedStudents.map((kid) => (
                            <option key={kid.id} value={kid.id}>
                              {kid.full_name} ({kid.school_level})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Subject (e.g. Core Maths)"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={studentLevel}
                        onChange={(e) => setStudentLevel(e.target.value)}
                        placeholder="Level (e.g. JHS 2, SHS)"
                        className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        max={14}
                        required
                        value={sessionsPerWeek}
                        onChange={(e) => setSessionsPerWeek(e.target.value)}
                        placeholder="Sessions / week"
                        className="border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <select
                      value={preferredMode}
                      onChange={(e) => setPreferredMode(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
                    >
                      <option value="in-person">In-person / Home</option>
                      <option value="online">Online</option>
                    </select>

                    <input
                      type="text"
                      value={preferredSchedule}
                      onChange={(e) => setPreferredSchedule(e.target.value)}
                      placeholder="Preferred days/times (e.g. Tue & Thu 4pm)"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                    />

                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share syllabus goals, exam dates, or neighborhood notes..."
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                    />

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-xl bg-emerald-700 text-white py-3 text-sm font-semibold hover:bg-emerald-800 transition disabled:opacity-50"
                    >
                      {sessionUser
                        ? submitting
                          ? 'Sending request...'
                          : 'Send Lesson Request'
                        : 'Log in to Send Request'}
                    </button>
                  </form>
                </div>
              </aside>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
