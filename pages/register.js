import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { supabase } from '../lib/supabaseClient';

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
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const qRole = router.query.role;
    if (qRole && ['student', 'parent', 'tutor'].includes(String(qRole))) {
      setRole(String(qRole));
    }
  }, [router.query.role]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    const normalizedPhone = phone.trim();
    const combinedLocation = address.trim()
      ? `${address.trim()}, ${city}`
      : city;

    // Check if phone number is already registered before creating the auth account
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
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    // If email confirmation is disabled, Supabase returns an active session immediately
    if (data?.session) {
      router.push(`/dashboard/${role}`);
      return;
    }

    setInfo(
      'Account created. Check your email to confirm your address, then log in to access your dashboard.'
    );
    setLoading(false);
  };

  return (
    <>
      <Head>
        <title>Create Account | GH Home Tutors</title>
      </Head>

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
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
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
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <input
              type="email"
              placeholder="Email Address"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
            />
            <input
              type="tel"
              placeholder="Phone / WhatsApp (e.g. 0240000000)"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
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
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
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
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
            />

            <input
              type="password"
              placeholder="Password (min. 6 characters)"
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white py-3 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition disabled:opacity-50"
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
    </>
  );
}
