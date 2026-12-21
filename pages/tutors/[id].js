import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import Script from 'next/script';
import { supabase } from '../../lib/supabaseClient';

const UNLOCK_FEE_GHS = 50;

export default function TutorDetailPage() {
  const router = useRouter();
  const { id } = router.query;

  const [tutor, setTutor] = useState(null);
  const [ratingStats, setRatingStats] = useState({ avg: null, count: 0 });
  const [loading, setLoading] = useState(true);
  const [sessionUser, setSessionUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [contact, setContact] = useState({ phone: '', email: '' });
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!id) return;

    async function loadTutorAndAccess() {
      setLoading(true);
      setError('');

      // 1. Load public tutor profile from directory view
      const { data: tutorData, error: tutorError } = await supabase
        .from('public_tutor_directory')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (tutorError || !tutorData) {
        setError('Tutor profile could not be found.');
        setLoading(false);
        return;
      }

      setTutor(tutorData);

      // Load average star rating for this tutor
      const { data: reviewRows } = await supabase
        .from('tutor_reviews')
        .select('rating')
        .eq('tutor_id', id);

      if (reviewRows && reviewRows.length > 0) {
        const total = reviewRows.reduce(
          (sum, r) => sum + (Number(r.rating) || 0),
          0
        );
        setRatingStats({
          avg: (total / reviewRows.length).toFixed(1),
          count: reviewRows.length,
        });
      } else {
        setRatingStats({ avg: null, count: 0 });
      }

      // 2. Check current user session
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user || null;
      setSessionUser(user);

      if (user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, full_name, email, role')
          .eq('id', user.id)
          .maybeSingle();
        setUserProfile(profileData || null);

        // 3. Check if already unlocked (paid, owner, or admin)
        const { data: contactRows } = await supabase.rpc(
          'get_unlocked_tutor_contact',
          { target_tutor_id: id }
        );

        if (contactRows && contactRows.length > 0) {
          setIsUnlocked(true);
          setContact({
            phone: contactRows[0].phone || 'Not provided',
            email: contactRows[0].email || 'Not provided',
          });
        }
      }

      setLoading(false);
    }

    loadTutorAndAccess();
  }, [id]);

  const handlePayToUnlock = () => {
    setError('');
    setMessage('');

    if (!sessionUser) {
      router.push(`/login?next=${encodeURIComponent(router.asPath)}`);
      return;
    }

    const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!publicKey) {
      setError(
        'Paystack is not configured yet. Add NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY in Vercel environment variables.'
      );
      return;
    }

    const customerEmail = (userProfile?.email || sessionUser.email || '').trim();
    if (!customerEmail) {
      setError('A valid email address is required to process payment.');
      return;
    }

    if (typeof window === 'undefined' || !window.PaystackPop) {
      setError('Payment window is still loading. Please try again in a second.');
      return;
    }

    setPaying(true);

    const reference = `GHT-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

    const recordUnlockAndReveal = async (paystackRef) => {
      try {
        // Record the unlock in Supabase
        const { error: insertError } = await supabase
          .from('contact_unlocks')
          .insert({
            user_id: sessionUser.id,
            tutor_id: id,
            paystack_reference: paystackRef,
            amount_ghs: UNLOCK_FEE_GHS,
          });

        if (insertError && insertError.code !== '23505') {
          throw insertError;
        }

        // Fetch the newly unlocked contact details
        const { data: contactRows, error: rpcError } = await supabase.rpc(
          'get_unlocked_tutor_contact',
          { target_tutor_id: id }
        );

        if (rpcError) throw rpcError;

        if (contactRows && contactRows.length > 0) {
          setContact({
            phone: contactRows[0].phone || 'Not provided',
            email: contactRows[0].email || 'Not provided',
          });
          setIsUnlocked(true);
          setMessage(
            'Payment successful! You can now view this tutor’s phone number and email.'
          );
        }
      } catch (err) {
        setError(
          err.message ||
            'Payment received, but unlocking failed. Please contact support with ref: ' +
              paystackRef
        );
      } finally {
        setPaying(false);
      }
    };

    try {
      const handler = window.PaystackPop.setup({
        key: publicKey,
        email: customerEmail,
        amount: UNLOCK_FEE_GHS * 100, // Paystack expects amount in pesewas
        currency: 'GHS',
        ref: reference,
        metadata: {
          custom_fields: [
            {
              display_name: 'Tutor ID',
              variable_name: 'tutor_id',
              value: String(id),
            },
            {
              display_name: 'Purpose',
              variable_name: 'purpose',
              value: 'Unlock Tutor Contact Details',
            },
          ],
        },
        callback: function (response) {
          recordUnlockAndReveal(response.reference);
        },
        onClose: function () {
          setPaying(false);
        },
      });

      handler.openIframe();
    } catch (err) {
      setError(err.message || 'Could not open payment window. Please try again.');
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <p className="text-sm text-slate-600">Loading tutor profile...</p>
      </div>
    );
  }

  if (error && !tutor) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-4 gap-4">
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 px-4 py-3 rounded-xl">
          {error}
        </p>
        <Link
          href="/tutors"
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          ← Back to Tutors Directory
        </Link>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{tutor.full_name} | GH Home Tutors</title>
      </Head>

      {/* Paystack Inline Checkout Script */}
      <Script src="https://js.paystack.co/v1/inline.js" strategy="afterInteractive" />

      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold text-slate-900">
              GH Home <span className="text-emerald-700">Tutors</span>
            </Link>
            <Link
              href="/tutors"
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              ← Back to Directory
            </Link>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
          {message && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
              {message}
            </div>
          )}
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              {tutor.avatar_url ? (
                <img
                  src={tutor.avatar_url}
                  alt={tutor.full_name}
                  className="h-20 w-20 rounded-full object-cover border border-slate-300 shrink-0"
                />
              ) : (
                <div className="h-20 w-20 rounded-full bg-emerald-100 text-emerald-800 font-bold text-2xl flex items-center justify-center border border-emerald-200 shrink-0">
                  {(tutor.full_name || 'T').charAt(0).toUpperCase()}
                </div>
              )}

              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-900">
                    {tutor.full_name}
                  </h1>
                  {tutor.verification_status === 'verified' && (
                    <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                      Verified
                    </span>
                  )}
                </div>
                {tutor.headline && (
                  <p className="text-sm font-medium text-emerald-800 mt-1">
                    {tutor.headline}
                  </p>
                )}
                <p className="text-xs font-semibold text-amber-600 mt-1">
                  {ratingStats.avg
                    ? `★ ${ratingStats.avg} / 5 (${ratingStats.count} ${
                        ratingStats.count === 1 ? 'review' : 'reviews'
                      })`
                    : 'No ratings yet'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {tutor.location || 'Ghana'} • {tutor.years_experience || 0}{' '}
                  yrs exp. •{' '}
                  <span className="capitalize">
                    {tutor.mode || 'In-person & Online'}
                  </span>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500">Monthly Rate</p>
                <p className="text-2xl font-bold text-slate-900">
                  {tutor.hourly_rate_ghs
                    ? `GH₵${Number(tutor.hourly_rate_ghs).toLocaleString()}`
                    : 'Negotiable'}
                </p>
                {tutor.hourly_rate_ghs && (
                  <p className="text-xs text-slate-500">per month</p>
                )}
              </div>
            </div>

            {tutor.bio && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h2 className="text-sm font-bold text-slate-900 mb-2">About</h2>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {tutor.bio}
                </p>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-100">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Subjects
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(tutor.subjects || []).map((s) => (
                    <span
                      key={s}
                      className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Levels
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(tutor.levels || []).map((l) => (
                    <span
                      key={l}
                      className="text-xs bg-slate-100 text-slate-800 px-2.5 py-1 rounded-full font-medium"
                    >
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {tutor.availability_notes && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Availability
                </h3>
                <p className="text-sm text-slate-700">{tutor.availability_notes}</p>
              </div>
            )}
          </section>

          {/* Contact Details + Paystack Paywall Card */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-1">
              Tutor Contact Details
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              {isUnlocked
                ? 'Unlocked! You can reach out to this tutor directly.'
                : `Pay a one-time fee of GH₵${UNLOCK_FEE_GHS} to unlock this tutor’s phone number and email address.`}
            </p>

            {isUnlocked ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-xs font-semibold text-emerald-800">
                    Phone / WhatsApp
                  </p>
                  <p className="text-base font-bold text-slate-900 mt-1">
                    {contact.phone}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-xs font-semibold text-emerald-800">
                    Email Address
                  </p>
                  <p className="text-base font-bold text-slate-900 mt-1 break-all">
                    {contact.email}
                  </p>
                </div>
              </div>
            ) : (
              <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-6 overflow-hidden">
                {/* Blurred placeholder contact details */}
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 select-none pointer-events-none blur-sm opacity-70"
                  aria-hidden="true"
                >
                  <div className="p-4 rounded-xl bg-white border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500">
                      Phone / WhatsApp
                    </p>
                    <p className="text-base font-bold text-slate-900 mt-1">
                      +233 24 000 0000
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500">
                      Email Address
                    </p>
                    <p className="text-base font-bold text-slate-900 mt-1">
                      tutor@example.com
                    </p>
                  </div>
                </div>

                {/* Paywall Overlay */}
                <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-5 border-t border-slate-200">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Contact Locked • GH₵{UNLOCK_FEE_GHS}
                    </p>
                    <p className="text-xs text-slate-600">
                      Secure instant payment via Mobile Money or Card (Paystack).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePayToUnlock}
                    disabled={paying}
                    className="bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition disabled:opacity-50 shrink-0"
                  >
                    {paying
                      ? 'Processing...'
                      : sessionUser
                      ? `Pay GH₵${UNLOCK_FEE_GHS} to Unlock`
                      : `Log in & Pay GH₵${UNLOCK_FEE_GHS}`}
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
    </>
  );
}
