import { useState } from 'react';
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

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    const userId = data.user.id;
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      router.push('/dashboard/student');
      return;
    }

    if (profile.is_active === false) {
      await supabase.auth.signOut();
      setError('This account has been suspended. Contact GH Home Tutors support.');
      setLoading(false);
      return;
    }

    const nextPath =
      typeof router.query.next === 'string' && router.query.next.startsWith('/')
        ? router.query.next
        : null;

    router.push(nextPath || ROLE_DASHBOARDS[profile.role] || '/dashboard/student');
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
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
            />
            <input
              type="password"
              placeholder="Password"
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
