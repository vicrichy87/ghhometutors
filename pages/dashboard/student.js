import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import EnquiryModal from '../../components/EnquiryModal';
import { supabase } from '../../lib/supabaseClient';

function StudentWorkspace({ user, profile }) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [tutorsById, setTutorsById] = useState({});
  const [tutorStatsById, setTutorStatsById] = useState({});
  const [reviewsByBooking, setReviewsByBooking] = useState({});
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (sectionId) => {
    setMobileMenuOpen(false);
    if (typeof document !== 'undefined') {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  useEffect(() => {
    async function loadBookings() {
      const { data } = await supabase
        .from('booking_requests')
        .select('*')
        .eq('requester_id', user.id)
        .order('created_at', { ascending: false });

      const rows = data || [];
      setBookings(rows);

      // Load tutor details for all requested bookings
      const tutorIds = [...new Set(rows.map((b) => b.tutor_id).filter(Boolean))];
      if (tutorIds.length > 0) {
        const { data: tutorRows } = await supabase
          .from('public_tutor_directory')
          .select('id, full_name, headline, location, avatar_url, subjects')
          .in('id', tutorIds);

        const tutorMap = {};
        (tutorRows || []).forEach((t) => {
          tutorMap[t.id] = t;
        });
        setTutorsById(tutorMap);

        // Load all ratings for these tutors to compute average star rating
        const { data: allTutorReviews } = await supabase
          .from('tutor_reviews')
          .select('tutor_id, rating')
          .in('tutor_id', tutorIds);

        const statsMap = {};
        (allTutorReviews || []).forEach((r) => {
          if (!statsMap[r.tutor_id]) {
            statsMap[r.tutor_id] = { total: 0, count: 0 };
          }
          statsMap[r.tutor_id].total += Number(r.rating) || 0;
          statsMap[r.tutor_id].count += 1;
        });
        setTutorStatsById(statsMap);
      }

      // Load any reviews this student has already submitted
      const { data: reviewRows } = await supabase
        .from('tutor_reviews')
        .select('*')
        .eq('student_id', user.id);

      const reviewMap = {};
      (reviewRows || []).forEach((r) => {
        reviewMap[r.booking_id] = r;
      });
      setReviewsByBooking(reviewMap);
    }

    loadBookings();
  }, [user.id]);

  const openTutorModal = (booking) => {
    const existing = reviewsByBooking[booking.id];
    setSelectedBooking(booking);
    setRating(existing?.rating || 0);
    setFeedback(existing?.feedback || '');
    setReviewMessage('');
    setReviewError('');
  };

  const closeTutorModal = () => {
    setSelectedBooking(null);
    setRating(0);
    setFeedback('');
    setReviewMessage('');
    setReviewError('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedBooking) return;

    if (rating < 1 || rating > 5) {
      setReviewError('Please select a star rating from 1 to 5.');
      return;
    }

    setSubmittingReview(true);
    setReviewMessage('');
    setReviewError('');

    try {
      const payload = {
        booking_id: selectedBooking.id,
        student_id: user.id,
        tutor_id: selectedBooking.tutor_id,
        rating,
        feedback: feedback.trim() || null,
        updated_at: new Date().toISOString(),
      };

      const { data: saved, error: upsertError } = await supabase
        .from('tutor_reviews')
        .upsert(payload, { onConflict: 'booking_id' })
        .select()
        .single();

      if (upsertError) throw upsertError;

      setReviewsByBooking((prev) => ({
        ...prev,
        [selectedBooking.id]: saved,
      }));

      // Immediately refresh average rating stats for this tutor
      const { data: refreshedReviews } = await supabase
        .from('tutor_reviews')
        .select('rating')
        .eq('tutor_id', selectedBooking.tutor_id);

      const total = (refreshedReviews || []).reduce(
        (sum, r) => sum + (Number(r.rating) || 0),
        0
      );
      const count = (refreshedReviews || []).length;
      setTutorStatsById((prev) => ({
        ...prev,
        [selectedBooking.tutor_id]: { total, count },
      }));

      setReviewMessage('Thank you! Your rating and feedback have been saved.');
    } catch (err) {
      setReviewError(err.message || 'Could not save your review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid image file (JPG, PNG, or WebP).');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be 2 MB or smaller.');
      return;
    }

    setUploadingAvatar(true);
    setMessage('');
    setError('');

    try {
      const ext = file.name.split('.').pop();
      const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const newUrl = publicUrlData.publicUrl;

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: newUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      setAvatarUrl(newUrl);
      setMessage('Profile picture updated.');
    } catch (err) {
      setError(err.message || 'Could not upload profile picture.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    if (!avatarUrl) return;
    setUploadingAvatar(true);
    setMessage('');
    setError('');

    try {
      const marker = '/avatars/';
      const idx = avatarUrl.indexOf(marker);
      if (idx !== -1) {
        const storagePath = avatarUrl.slice(idx + marker.length);
        await supabase.storage.from('avatars').remove([storagePath]);
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', user.id);

      if (updateError) throw updateError;

      setAvatarUrl('');
      setMessage('Profile picture removed.');
    } catch (err) {
      setError(err.message || 'Could not remove profile picture.');
    } finally {
      setUploadingAvatar(false);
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
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold text-slate-900">
              GH Home <span className="text-emerald-700">Tutors</span>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-4 text-sm">
              <button
                type="button"
                onClick={() => setShowEnquiryModal(true)}
                className="text-slate-600 hover:text-emerald-700 font-medium"
              >
                Complaints / Enquiries
              </button>
              <Link href="/tutors" className="text-slate-600 hover:text-slate-900">
                Browse Tutors
              </Link>
              <button
                onClick={handleSignOut}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
              >
                Sign out
              </button>
            </div>

            {/* Mobile Controls */}
            <div className="flex md:hidden items-center gap-2">
              <button
                onClick={handleSignOut}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50"
              >
                Sign out
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle dashboard menu"
                aria-expanded={mobileMenuOpen}
                className="inline-flex items-center justify-center p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition"
              >
                {mobileMenuOpen ? (
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Hamburger Dropdown Menu */}
          {mobileMenuOpen && (
            <nav
              aria-label="Mobile student navigation"
              className="md:hidden border-t border-slate-200 bg-white shadow-lg"
            >
              <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col gap-1 text-sm font-semibold text-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowEnquiryModal(true);
                  }}
                  className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Complaints / Enquiries
                </button>
                <Link
                  href="/tutors"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Browse Tutors
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection('lesson-requests-section')}
                  className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  My Lesson Requests ({bookings.length})
                </button>
              </div>
            </nav>
          )}
        </header>

        <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h1 className="text-xl font-bold mb-4">Student Profile</h1>

            {message && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">
                {message}
              </div>
            )}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={profile.full_name || 'Student photo'}
                  className="h-20 w-20 rounded-full object-cover border border-slate-300"
                />
              ) : (
                <div className="h-20 w-20 rounded-full bg-emerald-100 text-emerald-800 font-bold text-2xl flex items-center justify-center border border-emerald-200">
                  {(profile.full_name || 'S').charAt(0).toUpperCase()}
                </div>
              )}

              <div className="flex-1 space-y-1">
                <h2 className="text-lg font-bold text-slate-900">
                  {profile.full_name}
                </h2>
                <p className="text-sm text-slate-600">
                  Sex:{' '}
                  <span className="font-semibold capitalize text-slate-900">
                    {profile.sex || 'Not specified'}
                  </span>
                </p>
                <p className="text-xs text-slate-500">
                  {profile.email}
                  {profile.location ? ` • ${profile.location}` : ''}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <label className="cursor-pointer inline-flex items-center px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition">
                    {uploadingAvatar
                      ? 'Working...'
                      : avatarUrl
                      ? 'Change Photo'
                      : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                      className="hidden"
                    />
                  </label>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={uploadingAvatar}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg border border-red-200 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section
            id="lesson-requests-section"
            className="bg-white rounded-2xl border border-slate-200 p-6 scroll-mt-20"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">
                My Lesson Requests ({bookings.length})
              </h2>
              <Link
                href="/tutors"
                className="text-xs font-semibold bg-emerald-700 text-white px-3.5 py-2 rounded-lg hover:bg-emerald-800"
              >
                Find a Tutor
              </Link>
            </div>

            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">
                You have not requested any lessons yet.
              </p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => {
                  const tutor = tutorsById[b.tutor_id];
                  const existingReview = reviewsByBooking[b.id];
                  return (
                    <button
                      type="button"
                      key={b.id}
                      onClick={() => openTutorModal(b)}
                      className="w-full text-left border border-slate-200 rounded-xl p-4 hover:border-emerald-400 hover:bg-emerald-50/30 transition"
                    >
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span>
                          {b.subject} • {b.student_level}
                        </span>
                        <span className="capitalize text-emerald-700">
                          {b.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Tutor:{' '}
                        <span className="font-semibold text-slate-900">
                          {tutor?.full_name || 'View Tutor'}
                        </span>
                        {existingReview && (
                          <span className="ml-2 text-amber-500 font-semibold">
                            {'★'.repeat(existingReview.rating)}
                            {'☆'.repeat(5 - existingReview.rating)}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Mode: {b.preferred_mode} • {b.sessions_per_week}x/week
                      </p>
                      {b.message && (
                        <p className="text-xs text-slate-700 mt-2">{b.message}</p>
                      )}
                      <p className="text-[11px] font-semibold text-emerald-700 mt-2">
                        {existingReview
                          ? 'Click to view tutor or edit your rating →'
                          : 'Click to view tutor & leave a rating →'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </main>

        {/* Tutor Rating & Feedback Modal */}
        {selectedBooking && (
          <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={closeTutorModal}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              {(() => {
                const tutor = tutorsById[selectedBooking.tutor_id];
                const tutorName = tutor?.full_name || 'Tutor';
                const stats = tutorStatsById[selectedBooking.tutor_id];
                const avgRating =
                  stats && stats.count > 0
                    ? (stats.total / stats.count).toFixed(1)
                    : null;
                return (
                  <>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        {tutor?.avatar_url ? (
                          <img
                            src={tutor.avatar_url}
                            alt={tutorName}
                            className="h-14 w-14 rounded-full object-cover border border-slate-300"
                          />
                        ) : (
                          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-800 font-bold text-lg flex items-center justify-center border border-emerald-200">
                            {tutorName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">
                            {tutorName}
                          </h3>
                          <p className="text-xs font-semibold text-amber-600 mt-0.5">
                            {avgRating
                              ? `★ ${avgRating} / 5 (${stats.count} ${
                                  stats.count === 1 ? 'review' : 'reviews'
                                })`
                              : 'No ratings yet'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {selectedBooking.subject} •{' '}
                            {selectedBooking.student_level}
                          </p>
                          {tutor?.location && (
                            <p className="text-xs text-slate-500">
                              {tutor.location}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={closeTutorModal}
                        className="text-slate-400 hover:text-slate-700 text-xl leading-none font-bold px-1"
                        aria-label="Close"
                      >
                        ×
                      </button>
                    </div>

                    {reviewMessage && (
                      <div className="mb-3 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-medium">
                        {reviewMessage}
                      </div>
                    )}
                    {reviewError && (
                      <div className="mb-3 p-3 rounded-xl bg-red-50 text-red-700 text-xs">
                        {reviewError}
                      </div>
                    )}

                    <form onSubmit={handleSubmitReview} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          Rate this Tutor
                        </label>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setRating(star)}
                              className={`text-3xl leading-none transition ${
                                star <= rating
                                  ? 'text-amber-400 scale-105'
                                  : 'text-slate-300 hover:text-amber-200'
                              }`}
                              aria-label={`Rate ${star} out of 5 stars`}
                            >
                              ★
                            </button>
                          ))}
                          {rating > 0 && (
                            <span className="ml-2 text-xs font-semibold text-slate-600">
                              {rating} / 5
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Feedback about the Tutor
                        </label>
                        <textarea
                          rows={3}
                          placeholder="Share how the lessons went, teaching style, punctuality, etc..."
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                          className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2">
                        <Link
                          href={`/tutors/${selectedBooking.tutor_id}`}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          View full profile
                        </Link>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={closeTutorModal}
                            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Close
                          </button>
                          <button
                            type="submit"
                            disabled={submittingReview}
                            className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {submittingReview
                              ? 'Saving...'
                              : reviewsByBooking[selectedBooking.id]
                              ? 'Update Review'
                              : 'Submit Review'}
                          </button>
                        </div>
                      </div>
                    </form>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        <EnquiryModal
          isOpen={showEnquiryModal}
          onClose={() => setShowEnquiryModal(false)}
          user={user}
          profile={profile}
        />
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
