import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { supabase } from '../lib/supabaseClient';

const ROLE_DASHBOARDS = {
  admin: '/dashboard/admin',
  tutor: '/dashboard/tutor',
  parent: '/dashboard/parent',
  student: '/dashboard/student',
};

function getSafeNextPath(nextParam) {
  if (typeof nextParam !== 'string') return null;
  if (!nextParam.startsWith('/') || nextParam.startsWith('//')) return null;
  return nextParam;
}

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Show suspension message if redirected from ProtectedRoute with ?suspended=1
  useEffect(() => {
    if (router.isReady && router.query.suspended === '1') {
      setError('Your account has been suspended. Please contact the admin.');
    }
  }, [router.isReady, router.query.suspended]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      const userId = data?.user?.id;
      if (!userId) {
        setError('Sign-in succeeded, but no user session was returned.');
        setLoading(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, is_active')
        .eq('id', userId)
        .maybeSingle();

      if (profileError) {
        setError(`Profile lookup failed: ${profileError.message}`);
        setLoading(false);
        return;
      }

      if (!profile) {
        setError('No profile record was found for this account in public.profiles.');
        setLoading(false);
        return;
      }

      if (profile.is_active === false) {
        await supabase.auth.signOut();
        setError('Your account has been suspended. Please contact the admin.');
        setLoading(false);
        return;
      }

      const nextPath = getSafeNextPath(router.query?.next);
      const destination =
        nextPath || ROLE_DASHBOARDS[profile.role] || '/dashboard/student';

      const navigated = await router.push(destination);
      if (!navigated && typeof window !== 'undefined') {
        window.location.assign(destination);
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please try again.');
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Log In | GH Home Tutors</title>
      </Head>

      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <img src="/logo.png" alt="GH Home Tutors" className="h-8 w-auto" />
            <span className="font-bold text-slate-900">
              GH Home <span className="text-emerald-700">Tutors</span>
            </span>
          </Link>

          <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="text-sm text-slate-600 mt-1 mb-6">
            Sign in to manage lessons, learners, tutor listings, or platform operations.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="email"
              placeholder="Email Address"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-emerald-600"
            />
            <input
              type="password"
              placeholder="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-emerald-600"
            />
            <input
              type="password"
              placeholder="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-700 text-white py-3 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Log In'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            New to GH Home Tutors?{' '}
            <Link href="/register" className="text-emerald-700 font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
