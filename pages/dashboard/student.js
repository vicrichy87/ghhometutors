import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import { supabase } from '../../lib/supabaseClient';

function StudentWorkspace({ user, profile }) {
  const router = useRouter();
  const [bookings, setBookings] = useState([]);
  const [reviewBookingId, setReviewBookingId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('booking_requests')
        .select('*')
        .eq('requester_id', user.id)
        .order('created_at', { ascending: false });
      setBookings(data || []);
    }
    load();
  }, [user.id]);

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewMsg('');
    const target = bookings.find((b) => b.id === reviewBookingId);
    if (!target) return;

    const { error } = await supabase.from('reviews').insert({
      booking_id: target.id,
      reviewer_id: user.id,
      tutor_id: target.tutor_id,
      rating: Number(rating),
      comment: comment.trim() || null,
    });

    setReviewMsg(error ? error.message : 'Review submitted. Tutor rating updated.');
    if (!error) {
      setComment('');
      setReviewBookingId('');
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <>
      <Head>
        <title>Student Dashboard | GH Home Tutors</title>
      </Head>
      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold">
              GH Home <span className="text-emerald-700">Tutors</span>
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/tutors" className="bg-emerald-700 text-white px-3.5 py-1.5 rounded-lg font-medium">
                Browse Tutors
              </Link>
              <button
                onClick={handleSignOut}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h1 className="text-xl font-bold">Hi, {profile.full_name}</h1>
            <p className="text-sm text-slate-500 mb-4">Your lesson requests &amp; status.</p>
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">No bookings yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div key={b.id} className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">{b.subject} • {b.student_level}</div>
                      <div className="text-xs text-slate-500">{b.preferred_mode}</div>
                    </div>
                    <span className="text-xs font-semibold capitalize text-emerald-700">{b.status}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold mb-3">Leave a Tutor Review</h2>
            {reviewMsg && (
              <div className="mb-3 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">
                {reviewMsg}
              </div>
            )}
            <form onSubmit={submitReview} className="space-y-3">
              <select
                value={reviewBookingId}
                onChange={(e) => setReviewBookingId(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white"
              >
                <option value="">Select a booking</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.subject} ({b.status})
                  </option>
                ))}
              </select>
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Stars</option>
                ))}
              </select>
              <textarea
                rows={3}
                placeholder="Share how the lessons went..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-semibold"
              >
                Submit Review
              </button>
            </form>
          </section>
        </main>
      </div>
    </>
  );
}

export default function StudentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['student', 'admin']}>
      {(props) => <StudentWorkspace {...props} />}
    </ProtectedRoute>
  );
}
