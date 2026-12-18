import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import { supabase } from '../../lib/supabaseClient';

function ParentWorkspace({ user, profile }) {
  const router = useRouter();
  const [children, setChildren] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [childName, setChildName] = useState('');
  const [schoolLevel, setSchoolLevel] = useState('JHS 1');
  const [curriculum, setCurriculum] = useState('GES');
  const [goals, setGoals] = useState('');

  useEffect(() => {
    async function load() {
      const { data: kids } = await supabase
        .from('students_managed')
        .select('*')
        .eq('parent_id', user.id)
        .order('created_at', { ascending: false });

      const { data: reqs } = await supabase
        .from('booking_requests')
        .select('*')
        .eq('requester_id', user.id)
        .order('created_at', { ascending: false });

      setChildren(kids || []);
      setBookings(reqs || []);
    }
    load();
  }, [user.id]);

  const addChild = async (e) => {
    e.preventDefault();
    const { data, error } = await supabase
      .from('students_managed')
      .insert({
        parent_id: user.id,
        full_name: childName.trim(),
        school_level: schoolLevel.trim(),
        curriculum: curriculum.trim() || null,
        learning_goals: goals.trim() || null,
      })
      .select()
      .single();

    if (!error && data) {
      setChildren((prev) => [data, ...prev]);
      setChildName('');
      setGoals('');
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <>
      <Head>
        <title>Parent Dashboard | GH Home Tutors</title>
      </Head>
      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold">
              GH Home <span className="text-emerald-700">Tutors</span>
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/tutors" className="bg-emerald-700 text-white px-3.5 py-1.5 rounded-lg font-medium">
                Find a Tutor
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

        <main className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6">
            <h1 className="text-xl font-bold mb-1">Welcome, {profile.full_name}</h1>
            <p className="text-sm text-slate-500 mb-5">Add and manage learners in your household.</p>

            <form onSubmit={addChild} className="space-y-3 mb-6">
              <input
                type="text"
                required
                placeholder="Child's Full Name"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Level (e.g. Primary 5, SHS 2)"
                  value={schoolLevel}
                  onChange={(e) => setSchoolLevel(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Curriculum (GES, IGCSE)"
                  value={curriculum}
                  onChange={(e) => setCurriculum(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Learning goals (optional)"
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-semibold"
              >
                Add Learner
              </button>
            </form>

            <div className="space-y-2.5">
              {children.map((c) => (
                <div key={c.id} className="border border-slate-200 rounded-xl p-3.5">
                  <div className="font-semibold text-sm">{c.full_name}</div>
                  <div className="text-xs text-slate-500">
                    {c.school_level} {c.curriculum ? `• ${c.curriculum}` : ''}
                  </div>
                  {c.learning_goals && <div className="text-xs text-slate-600 mt-1">{c.learning_goals}</div>}
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold mb-4">Tutor Requests ({bookings.length})</h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">
                No requests sent yet. <Link href="/tutors" className="text-emerald-700 underline">Browse tutors</Link>.
              </p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div key={b.id} className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">{b.subject} • {b.student_level}</div>
                      <div className="text-xs text-slate-500">{b.preferred_mode} • {b.sessions_per_week}x/week</div>
                    </div>
                    <span className="text-xs font-semibold capitalize px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800">
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </>
  );
}

export default function ParentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['parent', 'admin']}>
      {(props) => <ParentWorkspace {...props} />}
    </ProtectedRoute>
  );
}
