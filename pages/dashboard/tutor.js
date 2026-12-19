import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import { supabase } from '../../lib/supabaseClient';

function TutorWorkspace({ user, profile }) {
  const router = useRouter();
  const [tutorProfile, setTutorProfile] = useState({
    headline: '',
    bio: '',
    years_experience: 0,
    subjects_text: '',
    levels_text: '',
    hourly_rate_ghs: '',
    mode: 'both',
    availability_notes: '',
    is_published: false,
    verification_status: 'unverified',
  });
  const [bookings, setBookings] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function loadData() {
      const { data: tp } = await supabase
        .from('tutor_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (tp) {
        setTutorProfile({
          headline: tp.headline || '',
          bio: tp.bio || '',
          years_experience: tp.years_experience || 0,
          subjects_text: (tp.subjects || []).join(', '),
          levels_text: (tp.levels || []).join(', '),
          hourly_rate_ghs: tp.hourly_rate_ghs ?? '',
          mode: tp.mode || 'both',
          availability_notes: tp.availability_notes || '',
          is_published: Boolean(tp.is_published),
          verification_status: tp.verification_status || 'unverified',
        });
      }

      const { data: reqs } = await supabase
        .from('booking_requests')
        .select('*')
        .eq('tutor_id', user.id)
        .order('created_at', { ascending: false });

      setBookings(reqs || []);
    }

    loadData();
  }, [user.id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const subjects = tutorProfile.subjects_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const levels = tutorProfile.levels_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const { error } = await supabase.from('tutor_profiles').upsert({
      id: user.id,
      headline: tutorProfile.headline.trim(),
      bio: tutorProfile.bio.trim(),
      years_experience: Number(tutorProfile.years_experience) || 0,
      subjects,
      levels,
      hourly_rate_ghs:
        tutorProfile.hourly_rate_ghs === ''
          ? null
          : Number(tutorProfile.hourly_rate_ghs),
      mode: tutorProfile.mode,
      availability_notes: tutorProfile.availability_notes.trim(),
      is_published: tutorProfile.is_published,
    });

    setSaving(false);
    setMessage(error ? error.message : 'Tutor profile saved.');
  };

  const updateBookingStatus = async (bookingId, status) => {
    const { error } = await supabase
      .from('booking_requests')
      .update({ status })
      .eq('id', bookingId)
      .eq('tutor_id', user.id);

    if (!error) {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <>
      <Head>
        <title>Tutor Dashboard | GH Home Tutors</title>
      </Head>
      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold text-slate-900">
              GH Home <span className="text-emerald-700">Tutors</span>
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/tutors" className="text-slate-600 hover:text-slate-900">
                Public Directory
              </Link>
              <button
                onClick={handleSignOut}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-xl font-bold">Tutor Profile</h1>
                <p className="text-sm text-slate-500">
                  {profile.full_name} • Status:{' '}
                  <span className="capitalize font-medium">
                    {tutorProfile.verification_status}
                  </span>
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={tutorProfile.is_published}
                  onChange={(e) =>
                    setTutorProfile((p) => ({
                      ...p,
                      is_published: e.target.checked,
                    }))
                  }
                />
                Published
              </label>
            </div>

            {message && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">
                {message}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <input
                type="text"
                placeholder="Headline (e.g. WASSCE Core Maths & Physics Specialist)"
                value={tutorProfile.headline}
                onChange={(e) =>
                  setTutorProfile((p) => ({ ...p, headline: e.target.value }))
                }
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                placeholder="Short bio & teaching approach..."
                value={tutorProfile.bio}
                onChange={(e) =>
                  setTutorProfile((p) => ({ ...p, bio: e.target.value }))
                }
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Monthly Rate (GHS)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 1200"
                    value={tutorProfile.hourly_rate_ghs}
                    onChange={(e) =>
                      setTutorProfile((p) => ({
                        ...p,
                        hourly_rate_ghs: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 3"
                    value={tutorProfile.years_experience}
                    onChange={(e) =>
                      setTutorProfile((p) => ({
                        ...p,
                        years_experience: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teaching Mode
                  </label>
                  <select
                    value={tutorProfile.mode}
                    onChange={(e) =>
                      setTutorProfile((p) => ({ ...p, mode: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value="both">In-person &amp; Online</option>
                    <option value="in-person">In-person only</option>
                    <option value="online">Online only</option>
                  </select>
                </div>
              </div>
              <input
                type="text"
                placeholder="Subjects (comma-separated: Core Maths, Physics, ICT)"
                value={tutorProfile.subjects_text}
                onChange={(e) =>
                  setTutorProfile((p) => ({
                    ...p,
                    subjects_text: e.target.value,
                  }))
                }
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Levels (comma-separated: JHS, SHS, IGCSE)"
                value={tutorProfile.levels_text}
                onChange={(e) =>
                  setTutorProfile((p) => ({
                    ...p,
                    levels_text: e.target.value,
                  }))
                }
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Availability (e.g. Weekdays 4pm–7pm, Saturdays)"
                value={tutorProfile.availability_notes}
                onChange={(e) =>
                  setTutorProfile((p) => ({
                    ...p,
                    availability_notes: e.target.value,
                  }))
                }
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={saving}
                className="bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Tutor Profile'}
              </button>
            </form>
          </section>

          <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold mb-4">
              Incoming Requests ({bookings.length})
            </h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">No lesson requests yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="border border-slate-200 rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span>
                        {b.subject} • {b.student_level}
                      </span>
                      <span className="capitalize text-emerald-700">
                        {b.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Mode: {b.preferred_mode} • {b.sessions_per_week}x/week
                    </p>
                    {b.message && (
                      <p className="text-xs text-slate-700 mt-2">{b.message}</p>
                    )}
                    <div className="flex gap-2 mt-3">
                      {b.status === 'pending' && (
                        <>
                          <button
                            onClick={() => updateBookingStatus(b.id, 'accepted')}
                            className="text-xs bg-emerald-700 text-white px-3 py-1.5 rounded-lg"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => updateBookingStatus(b.id, 'declined')}
                            className="text-xs bg-slate-200 text-slate-800 px-3 py-1.5 rounded-lg"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {b.status === 'accepted' && (
                        <button
                          onClick={() =>
                            updateBookingStatus(b.id, 'completed')
                          }
                          className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-lg"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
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

export default function TutorDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['tutor', 'admin']}>
      {(props) => <TutorWorkspace {...props} />}
    </ProtectedRoute>
  );
}
