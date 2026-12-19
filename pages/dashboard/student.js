import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import { supabase } from '../../lib/supabaseClient';

function StudentWorkspace({ user, profile }) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadBookings() {
      const { data } = await supabase
        .from('booking_requests')
        .select('*')
        .eq('requester_id', user.id)
        .order('created_at', { ascending: false });

      setBookings(data || []);
    }

    loadBookings();
  }, [user.id]);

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
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold text-slate-900">
              GH Home <span className="text-emerald-700">Tutors</span>
            </Link>
            <div className="flex items-center gap-4 text-sm">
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
          </div>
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

          <section className="bg-white rounded-2xl border border-slate-200 p-6">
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

export default function StudentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['student', 'admin']}>
      {(props) => <StudentWorkspace {...props} />}
    </ProtectedRoute>
  );
}
