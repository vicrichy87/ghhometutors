import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import EnquiryModal from '../../components/EnquiryModal';
import { supabase } from '../../lib/supabaseClient';

function ParentWorkspace({ user, profile }) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneMessage, setPhoneMessage] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const [bookings, setBookings] = useState([]);

  const [specialRequest, setSpecialRequest] = useState({
    subject: '',
    teacher_preference: '',
    student_level: '',
    preferred_mode: 'in-person',
    message: '',
  });
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestSuccess, setRequestSuccess] = useState('');
  const [requestError, setRequestError] = useState('');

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
    async function loadData() {
      const { data: reqs } = await supabase
        .from('booking_requests')
        .select('*')
        .eq('requester_id', user.id)
        .order('created_at', { ascending: false });

      setBookings(reqs || []);
    }

    loadData();
  }, [user.id]);

  const validateImage = (file) => {
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid image file (JPG, PNG, or WebP).');
      return false;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be 2 MB or smaller.');
      return false;
    }
    return true;
  };

  const handleParentAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !validateImage(file)) return;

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

  const handleRemoveParentAvatar = async () => {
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

  const handleSavePhone = async () => {
    setPhoneMessage('');
    setPhoneError('');

    const normalizedPhone = phone.trim();
    if (!normalizedPhone) {
      setPhoneError('Please enter a valid phone number.');
      return;
    }

    setSavingPhone(true);

    try {
      // Only check for duplicates if the parent actually changed their number
      if (normalizedPhone !== (profile?.phone || '').trim()) {
        const { data: phoneTaken, error: phoneCheckError } = await supabase.rpc(
          'is_phone_registered',
          { check_phone: normalizedPhone }
        );

        if (phoneCheckError) throw phoneCheckError;

        if (phoneTaken) {
          setPhoneError('This phone number is already registered to another account.');
          setSavingPhone(false);
          return;
        }
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ phone: normalizedPhone })
        .eq('id', user.id);

      if (updateError) throw updateError;

      setPhoneMessage('Phone number updated successfully.');
    } catch (err) {
      setPhoneError(err.message || 'Could not update phone number.');
    } finally {
      setSavingPhone(false);
    }
  };

  const handleSpecialRequestSubmit = async (e) => {
    e.preventDefault();
    setRequestSuccess('');
    setRequestError('');

    if (!specialRequest.subject.trim() && !specialRequest.teacher_preference.trim()) {
      setRequestError('Please specify a subject or the type of teacher you need.');
      return;
    }

    setSubmittingRequest(true);

    try {
      const details = [
        specialRequest.subject.trim()
          ? `Subject Needed: ${specialRequest.subject.trim()}`
          : null,
        specialRequest.teacher_preference.trim()
          ? `Teacher Preference: ${specialRequest.teacher_preference.trim()}`
          : null,
        specialRequest.student_level.trim()
          ? `Student Level: ${specialRequest.student_level.trim()}`
          : null,
        `Preferred Mode: ${specialRequest.preferred_mode}`,
        specialRequest.message.trim()
          ? `Details: ${specialRequest.message.trim()}`
          : null,
      ]
        .filter(Boolean)
        .join('\n');

      const { error: insertError } = await supabase.from('enquiries').insert({
        full_name: profile?.full_name || 'Parent',
        email: profile?.email || user?.email || '',
        phone: phone.trim() || profile?.phone || null,
        type: 'enquiry',
        subject: `Special Request: ${specialRequest.subject.trim() || specialRequest.teacher_preference.trim()}`,
        message: details,
        status: 'open',
      });

      if (insertError) throw insertError;

      setSpecialRequest({
        subject: '',
        teacher_preference: '',
        student_level: '',
        preferred_mode: 'in-person',
        message: '',
      });
      setRequestSuccess(
        'Your special request has been submitted! Our team will review it and match you with a suitable tutor shortly.'
      );
    } catch (err) {
      setRequestError(err.message || 'Could not submit your special request.');
    } finally {
      setSubmittingRequest(false);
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
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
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
              aria-label="Mobile parent navigation"
              className="md:hidden border-t border-slate-200 bg-white shadow-lg"
            >
              <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col gap-1 text-sm font-semibold text-slate-700">
                <Link
                  href="/tutors"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Browse Tutors
                </Link>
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
                <button
                  type="button"
                  onClick={() => scrollToSection('lesson-requests-section')}
                  className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Lesson Requests ({bookings.length})
                </button>
              </div>
            </nav>
          )}
        </header>

        <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
          {/* Parent Profile Card */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h1 className="text-xl font-bold mb-4">Parent Profile</h1>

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
                  alt={profile.full_name || 'Parent photo'}
                  className="h-20 w-20 rounded-full object-cover border border-slate-300"
                />
              ) : (
                <div className="h-20 w-20 rounded-full bg-emerald-100 text-emerald-800 font-bold text-2xl flex items-center justify-center border border-emerald-200">
                  {(profile.full_name || 'P').charAt(0).toUpperCase()}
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
                      onChange={handleParentAvatarUpload}
                      disabled={uploadingAvatar}
                      className="hidden"
                    />
                  </label>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveParentAvatar}
                      disabled={uploadingAvatar}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg border border-red-200 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Editable Phone Number */}
            <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <label className="block text-sm font-semibold text-slate-900 mb-1">
                Phone / WhatsApp Number
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Keep your phone number up to date so tutors and our team can reach you easily.
              </p>
              {phoneMessage && (
                <div className="mb-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  {phoneMessage}
                </div>
              )}
              {phoneError && (
                <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                  {phoneError}
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="tel"
                  placeholder="e.g. 0240000000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={handleSavePhone}
                  disabled={savingPhone}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition disabled:opacity-50 whitespace-nowrap"
                >
                  {savingPhone ? 'Saving...' : 'Update Phone'}
                </button>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Special Request Form */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold mb-1">Special Request</h2>
              <p className="text-xs text-slate-500 mb-4">
                Need a particular subject or a specific type of teacher? Let us know and we will help find the right match.
              </p>

              {requestSuccess && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  {requestSuccess}
                </div>
              )}
              {requestError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {requestError}
                </div>
              )}

              <form onSubmit={handleSpecialRequestSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Needed *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Elective Maths, French, Phonics"
                    value={specialRequest.subject}
                    onChange={(e) =>
                      setSpecialRequest((f) => ({ ...f, subject: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Type of Teacher Preferred
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Female teacher, GES certified, patient with kids"
                    value={specialRequest.teacher_preference}
                    onChange={(e) =>
                      setSpecialRequest((f) => ({
                        ...f,
                        teacher_preference: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Class / Level
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. JHS 2, SHS 1"
                      value={specialRequest.student_level}
                      onChange={(e) =>
                        setSpecialRequest((f) => ({
                          ...f,
                          student_level: e.target.value,
                        }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Lesson Format
                    </label>
                    <select
                      value={specialRequest.preferred_mode}
                      onChange={(e) =>
                        setSpecialRequest((f) => ({
                          ...f,
                          preferred_mode: e.target.value,
                        }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    >
                      <option value="in-person">In-person / Home</option>
                      <option value="online">Online</option>
                      <option value="both">Both</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Additional Details
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Share preferred days/times, location, exam goals, or any other requirements..."
                    value={specialRequest.message}
                    onChange={(e) =>
                      setSpecialRequest((f) => ({ ...f, message: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="w-full bg-emerald-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
                >
                  {submittingRequest ? 'Submitting...' : 'Submit Special Request'}
                </button>
              </form>
            </section>

            {/* Lesson Requests */}
            <section className="lg:col-span-7 space-y-6">
              <div
                id="lesson-requests-section"
                className="bg-white rounded-2xl border border-slate-200 p-6 scroll-mt-20"
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold">
                    Lesson Requests ({bookings.length})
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
                    No lesson requests yet.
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
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>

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

export default function ParentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['parent', 'admin']}>
      {(props) => <ParentWorkspace {...props} />}
    </ProtectedRoute>
  );
}
