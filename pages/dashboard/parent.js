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

  const [children, setChildren] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [childForm, setChildForm] = useState({
    full_name: '',
    sex: '',
    grade_level: '',
    notes: '',
  });
  const [childPhotoFile, setChildPhotoFile] = useState(null);
  const [childPhotoPreview, setChildPhotoPreview] = useState('');
  const [addingChild, setAddingChild] = useState(false);
  const [updatingChildId, setUpdatingChildId] = useState(null);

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
      const { data: kids } = await supabase
        .from('students_managed')
        .select('*')
        .eq('parent_id', user.id)
        .order('created_at', { ascending: false });

      setChildren(kids || []);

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

  const handleChildPhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!validateImage(file)) return;

    setError('');
    setChildPhotoFile(file);
    setChildPhotoPreview(URL.createObjectURL(file));
  };

  const handleAddChild = async (e) => {
    e.preventDefault();
    setAddingChild(true);
    setMessage('');
    setError('');

    try {
      let uploadedChildUrl = null;

      if (childPhotoFile) {
        const ext = childPhotoFile.name.split('.').pop();
        const filePath = `${user.id}/child-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, childPhotoFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);

        uploadedChildUrl = publicUrlData.publicUrl;
      }

      const { data: inserted, error: insertError } = await supabase
        .from('students_managed')
        .insert({
          parent_id: user.id,
          full_name: childForm.full_name.trim(),
          sex: childForm.sex || null,
          grade_level: childForm.grade_level.trim(),
          notes: childForm.notes.trim() || null,
          avatar_url: uploadedChildUrl,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setChildren((prev) => [inserted, ...prev]);
      setChildForm({ full_name: '', sex: '', grade_level: '', notes: '' });
      setChildPhotoFile(null);
      setChildPhotoPreview('');
      setMessage('Child profile added.');
    } catch (err) {
      setError(err.message || 'Could not add child profile.');
    } finally {
      setAddingChild(false);
    }
  };

  const handleUpdateChildPhoto = async (childId, e) => {
    const file = e.target.files?.[0];
    if (!file || !validateImage(file)) return;

    setUpdatingChildId(childId);
    setMessage('');
    setError('');

    try {
      const ext = file.name.split('.').pop();
      const filePath = `${user.id}/child-${childId}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const newUrl = publicUrlData.publicUrl;

      const { error: updateError } = await supabase
        .from('students_managed')
        .update({ avatar_url: newUrl })
        .eq('id', childId)
        .eq('parent_id', user.id);

      if (updateError) throw updateError;

      setChildren((prev) =>
        prev.map((c) => (c.id === childId ? { ...c, avatar_url: newUrl } : c))
      );
      setMessage('Child photo updated.');
    } catch (err) {
      setError(err.message || 'Could not update child photo.');
    } finally {
      setUpdatingChildId(null);
      e.target.value = '';
    }
  };

  const handleRemoveChildPhoto = async (child) => {
    if (!child.avatar_url) return;

    setUpdatingChildId(child.id);
    setMessage('');
    setError('');

    try {
      const marker = '/avatars/';
      const idx = child.avatar_url.indexOf(marker);
      if (idx !== -1) {
        const storagePath = child.avatar_url.slice(idx + marker.length);
        await supabase.storage.from('avatars').remove([storagePath]);
      }

      const { error: updateError } = await supabase
        .from('students_managed')
        .update({ avatar_url: null })
        .eq('id', child.id)
        .eq('parent_id', user.id);

      if (updateError) throw updateError;

      setChildren((prev) =>
        prev.map((c) => (c.id === child.id ? { ...c, avatar_url: null } : c))
      );
      setMessage('Child photo removed.');
    } catch (err) {
      setError(err.message || 'Could not remove child photo.');
    } finally {
      setUpdatingChildId(null);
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
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Add Child Form */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold mb-4">Add a Child</h2>
              <form onSubmit={handleAddChild} className="space-y-4">
                <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  {childPhotoPreview ? (
                    <img
                      src={childPhotoPreview}
                      alt="Child preview"
                      className="h-14 w-14 rounded-full object-cover border border-slate-300"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-full bg-slate-200 text-slate-500 text-xs font-semibold flex items-center justify-center">
                      Photo
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-700 mb-1">
                      Child&apos;s Profile Picture (optional)
                    </p>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-emerald-800">
                        {childPhotoPreview ? 'Change' : 'Choose Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleChildPhotoSelect}
                          className="hidden"
                        />
                      </label>
                      {childPhotoPreview && (
                        <button
                          type="button"
                          onClick={() => {
                            setChildPhotoFile(null);
                            setChildPhotoPreview('');
                          }}
                          className="text-xs text-red-700 font-medium hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Child&apos;s Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ama Mensah"
                    value={childForm.full_name}
                    onChange={(e) =>
                      setChildForm((f) => ({ ...f, full_name: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Sex
                    </label>
                    <select
                      required
                      value={childForm.sex}
                      onChange={(e) =>
                        setChildForm((f) => ({ ...f, sex: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
                    >
                      <option value="">Select sex</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Class / Level
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. JHS 2"
                      value={childForm.grade_level}
                      onChange={(e) =>
                        setChildForm((f) => ({
                          ...f,
                          grade_level: e.target.value,
                        }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Learning Notes (optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Subjects needing help, exam goals, etc."
                    value={childForm.notes}
                    onChange={(e) =>
                      setChildForm((f) => ({ ...f, notes: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={addingChild}
                  className="w-full bg-emerald-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
                >
                  {addingChild ? 'Adding...' : 'Add Child'}
                </button>
              </form>
            </section>

            {/* Managed Children & Bookings */}
            <section className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-lg font-bold mb-4">
                  My Children ({children.length})
                </h2>

                {children.length === 0 ? (
                  <p className="text-sm text-slate-500">No children added yet.</p>
                ) : (
                  <div className="space-y-3">
                    {children.map((child) => (
                      <div
                        key={child.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-4 border border-slate-200 rounded-xl p-4"
                      >
                        {child.avatar_url ? (
                          <img
                            src={child.avatar_url}
                            alt={child.full_name}
                            className="h-14 w-14 rounded-full object-cover border border-slate-300"
                          />
                        ) : (
                          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-800 font-bold text-lg flex items-center justify-center border border-emerald-200">
                            {(child.full_name || 'C').charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className="flex-1">
                          <h3 className="font-bold text-slate-900">
                            {child.full_name}
                          </h3>
                          <p className="text-xs text-slate-600">
                            Sex:{' '}
                            <span className="capitalize font-semibold">
                              {child.sex || 'Not specified'}
                            </span>{' '}
                            - Level: {child.grade_level}
                          </p>
                          {child.notes && (
                            <p className="text-xs text-slate-500 mt-1">
                              {child.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50">
                            {updatingChildId === child.id
                              ? '...'
                              : child.avatar_url
                              ? 'Change Photo'
                              : 'Add Photo'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleUpdateChildPhoto(child.id, e)}
                              disabled={updatingChildId === child.id}
                              className="hidden"
                            />
                          </label>
                          {child.avatar_url && (
                            <button
                              type="button"
                              onClick={() => handleRemoveChildPhoto(child)}
                              disabled={updatingChildId === child.id}
                              className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-50"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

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
