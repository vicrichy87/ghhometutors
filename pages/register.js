import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import Script from 'next/script';
import { supabase } from '../lib/supabaseClient';

const TOP_TUTOR_FEE_GHS = 50;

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

export default function Register() {
  const router = useRouter();
  const [role, setRole] = useState('parent');
  const [fullName, setFullName] = useState('');
  const [sex, setSex] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Accra');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  // Top Tutor signup prompt state (tutors only)
  const [showTopTutorPrompt, setShowTopTutorPrompt] = useState(false);
  const [payingTopTutor, setPayingTopTutor] = useState(false);

  useEffect(() => {
    const qRole = router.query.role;
    if (qRole && ['student', 'parent', 'tutor'].includes(String(qRole))) {
      setRole(String(qRole));
    }
  }, [router.query.role]);

  const completeRegistration = async (paystackRef = null) => {
    setError('');
    setInfo('');
    setLoading(true);

    const normalizedPhone = phone.trim();
    const combinedLocation = address.trim()
      ? `${address.trim()}, ${city}`
      : city;

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          sex,
          date_of_birth: dateOfBirth,
          phone: normalizedPhone || null,
          location: combinedLocation,
          role,
        },
      },
    });

    if (signUpError) {
      setError(
        paystackRef
          ? `${signUpError.message} (Your payment ref: ${paystackRef})`
          : signUpError.message
      );
      setLoading(false);
      return;
    }

    const newUserId = data?.user?.id;

    // Send welcome email via Resend API route (non-blocking)
    try {
      await fetch('/api/send-welcome', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          fullName: fullName.trim(),
          role,
        }),
      });
    } catch (err) {
      console.error('Welcome email error:', err);
    }

    // If the tutor paid for the Top Tutor badge, record payment & activate 30-day badge
    if (paystackRef && newUserId && data?.session) {
      try {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

        await supabase.from('top_tutor_payments').insert({
          tutor_id: newUserId,
          paystack_reference: paystackRef,
          amount_ghs: TOP_TUTOR_FEE_GHS,
          starts_at: now.toISOString(),
          expires_at: expiresAt.toISOString(),
        });

        await supabase.from('tutor_profiles').upsert({
          id: newUserId,
          top_tutor_expires_at: expiresAt.toISOString(),
          is_published: true,
        });
      } catch (err) {
        // Keep registration flowing even if post-signup badge write needs support follow-up
        console.error('Top Tutor badge activation error:', err);
      }
    }

    // If email confirmation is disabled, Supabase returns an active session immediately
    if (data?.session) {
      router.push(`/dashboard/${role}`);
      return;
    }

    setInfo(
      paystackRef
        ? `Payment received (ref: ${paystackRef}) and account created! Check your email to confirm your address, then log in to access your Top Tutor dashboard.`
        : 'Account created. Check your email to confirm your address, then log in to access your dashboard.'
    );
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!acceptedPolicies) {
      setError('Please accept the Privacy Policy and Terms & Conditions to register.');
      return;
    }

    setLoading(true);

    const normalizedPhone = phone.trim();

    // Check if phone number is already registered before proceeding
    if (normalizedPhone) {
      const { data: phoneTaken, error: phoneCheckError } = await supabase.rpc(
        'is_phone_registered',
        { check_phone: normalizedPhone }
      );

      if (phoneCheckError) {
        setError('Could not verify phone number. Please try again.');
        setLoading(false);
        return;
      }

      if (phoneTaken) {
        setError('This phone number is already registered.');
        setLoading(false);
        return;
      }
    }

    // For tutors only, show the Free vs. Top Tutor prompt before registering
    if (role === 'tutor') {
      setLoading(false);
      setShowTopTutorPrompt(true);
      return;
    }

    // Parents and students register directly
    await completeRegistration(null);
  };

  const handleContinueFree = async () => {
    setShowTopTutorPrompt(false);
    await completeRegistration(null);
  };

  const handlePayAndRegisterTopTutor = () => {
    setError('');

    const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!publicKey) {
      setError(
        'Paystack is not configured yet. Add NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY in Vercel environment variables.'
      );
      setShowTopTutorPrompt(false);
      return;
    }

    const customerEmail = email.trim();
    if (!customerEmail) {
      setError('A valid email address is required to process payment.');
      setShowTopTutorPrompt(false);
      return;
    }

    if (typeof window === 'undefined' || !window.PaystackPop) {
      setError('Payment window is still loading. Please try again in a second.');
      return;
    }

    const reference = `GHT-TOP-REG-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    setPayingTopTutor(true);

    try {
      const handler = window.PaystackPop.setup({
        key: publicKey,
        email: customerEmail,
        amount: TOP_TUTOR_FEE_GHS * 100, // pesewas
        currency: 'GHS',
        ref: reference,
        metadata: {
          custom_fields: [
            {
              display_name: 'Full Name',
              variable_name: 'full_name',
              value: fullName.trim(),
            },
            {
              display_name: 'Plan',
              variable_name: 'plan',
              value: 'top_tutor_badge_signup_30_days',
            },
          ],
        },
        callback: function (response) {
          setPayingTopTutor(false);
          setShowTopTutorPrompt(false);
          completeRegistration(response.reference);
        },
        onClose: function () {
          setPayingTopTutor(false);
        },
      });

      handler.openIframe();
    } catch (err) {
      setError(err.message || 'Could not open payment window.');
      setPayingTopTutor(false);
    }
  };

  return (
    <>
      <Head>
        <title>Create Account | GH Home Tutors</title>
      </Head>
      <Script src="https://js.paystack.co/v1/inline.js" strategy="afterInteractive" />

      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <img src="/logo.png" alt="GH Home Tutors" className="h-8 w-auto" />
            <span className="font-bold text-slate-900">
              GH Home <span className="text-emerald-700">Tutors</span>
            </span>
          </Link>

          <h1 className="text-2xl font-bold text-slate-900">Create an account</h1>
          <p className="text-sm text-slate-600 mt-1 mb-6">
            Choose how you want to use GH Home Tutors.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'parent', label: 'Parent' },
                { key: 'student', label: 'Student' },
                { key: 'tutor', label: 'Tutor' },
              ].map((item) => (
                <button
                  type="button"
                  key={item.key}
                  onClick={() => setRole(item.key)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
                    role === item.key
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-emerald-600"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="sex"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Sex
                </label>
                <select
                  id="sex"
                  required
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-white focus:outline-none focus:border-emerald-600"
                >
                  <option value="">Select sex</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="dob"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Date of Birth
                </label>
                <input
                  id="dob"
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-white focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <input
              type="email"
              placeholder="Email Address"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-emerald-600"
            />
            <input
              type="tel"
              placeholder="Phone / WhatsApp (e.g. 0240000000)"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-emerald-600"
            />

            <div>
              <label
                htmlFor="city"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                City
              </label>
              <select
                id="city"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-white focus:outline-none focus:border-emerald-600"
              >
                {GHANA_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              placeholder="Address or Nearest Landmark (e.g. Near A&C Mall)"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-emerald-600"
            />

            <input
              type="password"
              placeholder="Password (min. 6 characters)"
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-emerald-600"
            />

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                required
                checked={acceptedPolicies}
                onChange={(e) => setAcceptedPolicies(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 shrink-0"
              />
              <span className="leading-relaxed">
                I have read and agree to the{' '}
                <Link
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 font-semibold hover:underline"
                >
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 font-semibold hover:underline"
                >
                  Terms &amp; Conditions
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !acceptedPolicies}
              className="w-full bg-slate-900 text-white py-3 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account...' : `Sign up as ${role}`}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link href="/login" className="text-emerald-700 font-semibold hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>

      {/* Tutor Signup Prompt Modal: Free vs Top Tutor Badge */}
      {showTopTutorPrompt && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => !payingTopTutor && setShowTopTutorPrompt(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 text-amber-900 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold mb-2">
                  ★ Top Tutor Badge
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  How would you like to join?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !payingTopTutor && setShowTopTutorPrompt(false)}
                className="text-slate-400 hover:text-slate-700 text-xl leading-none font-bold px-1"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Stand out from other tutors and be seen by thousands of students and parents!
              Top Tutors appear <span className="font-semibold text-slate-900">first</span> in
              the directory and search results with a highlighted gold badge.
            </p>

            <button
              type="button"
              onClick={handleContinueFree}
              disabled={payingTopTutor}
              className="mt-5 w-full rounded-xl bg-emerald-700 text-white py-3 px-4 text-sm font-bold shadow-md shadow-emerald-700/20 hover:bg-emerald-800 hover:-translate-y-0.5 transition-all disabled:opacity-50"
            >
              Continue for Free &rarr;
            </button>

            <div className="mt-4 rounded-xl border border-amber-300 bg-gradient-to-br from-amber-50 to-white p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">
                  Join as a Top Tutor
                </p>
                <p className="text-lg font-extrabold text-slate-900">
                  GH₵{TOP_TUTOR_FEE_GHS}
                  <span className="text-xs font-medium text-slate-500"> / month</span>
                </p>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-slate-700">
                <li>• Gold <span className="font-semibold">★ Top Tutor</span> badge on your card</li>
                <li>• Priority placement at the top of search results</li>
                <li>• Active for 30 days from today</li>
              </ul>
              <button
                type="button"
                onClick={handlePayAndRegisterTopTutor}
                disabled={payingTopTutor}
                className="mt-4 w-full rounded-xl bg-amber-500 text-slate-950 py-2.5 px-4 text-sm font-bold hover:bg-amber-400 transition disabled:opacity-50"
              >
                {payingTopTutor
                  ? 'Opening Paystack...'
                  : `Pay GH₵${TOP_TUTOR_FEE_GHS} & Join as Top Tutor`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
