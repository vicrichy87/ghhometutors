import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import EnquiryModal from '../../components/EnquiryModal';
import { supabase } from '../../lib/supabaseClient';

const TOP_TUTOR_FEE_GHS = 30;

const SUBJECT_OPTIONS = [
  'Core Maths',
  'Elective Maths',
  'Integrated Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English Language',
  'Literature-in-English',
  'Social Studies',
  'French',
  'ICT / Computing',
  'Coding & Programming',
  'Accounting',
  'Economics',
  'Business Management',
  'Geography',
  'History',
  'Government',
  'Religious & Moral Education',
  'Creative Arts',
  'Early Reading & Phonics',
  'Twi / Local Languages',
  'Remedial',
  'Vocational Training',
  'Islamic Studies',
  'Arabic Language',
];

const LEVEL_OPTIONS = [
  'KG / Early Years',
  'Lower Primary (P1–P3)',
  'Upper Primary (P4–P6)',
  'JHS / BECE',
  'SHS / WASSCE',
  'Cambridge Primary',
  'IGCSE',
  'A-Level',
  'IB',
  'University / Tertiary',
  'Adult Learner',
];

const ID_CARD_TYPES = [
  'Ghana Card',
  'International Passport',
  "Driver's License",
];

function MultiSelectDropdown({ label, placeholder, options, selected, onChange }) {
  const [open, setOpen] = useState(false);

  const toggleOption = (option) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  return (
    <div className="relative">
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        {label}
      </label>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[42px] border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white flex items-center justify-between gap-2 text-left hover:border-slate-400 focus:outline-none focus:border-emerald-600"
      >
        <span className="text-slate-700 truncate">
          {selected.length > 0 ? `${selected.length} selected` : placeholder}
        </span>
        <span className="text-xs text-slate-500">{open ? '▲' : '▼'}</span>
      </button>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {selected.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium"
            >
              {item}
              <button
                type="button"
                onClick={() => toggleOption(item)}
                className="hover:text-emerald-950 font-bold leading-none"
                aria-label={`Remove ${item}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute z-20 mt-1.5 w-full max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg p-2 space-y-1">
          {options.map((option) => {
            const checked = selected.includes(option);
            return (
              <label
                key={option}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm cursor-pointer transition ${
                  checked
                    ? 'bg-emerald-50 text-emerald-900 font-medium'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleOption(option)}
                  className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>{option}</span>
              </label>
            );
          })}
          <div className="pt-1.5 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-emerald-700 px-2.5 py-1 hover:bg-emerald-50 rounded-lg"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TutorWorkspace({ user, profile }) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneMessage, setPhoneMessage] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [tutorProfile, setTutorProfile] = useState({
    headline: '',
    bio: '',
    years_experience: 0,
    subjects: [],
    levels: [],
    hourly_rate_ghs: '',
    mode: 'both',
    availability_notes: '',
    is_published: false,
    verification_status: 'unverified',
    id_card_type: '',
    id_card_number: '',
    id_card_url: '',
    top_tutor_expires_at: null,
  });
  const [payingTopTutor, setPayingTopTutor] = useState(false);
  const [topTutorMessage, setTopTutorMessage] = useState('');
  const [topTutorError, setTopTutorError] = useState('');
  const [idFile, setIdFile] = useState(null);
  const [idPreviewUrl, setIdPreviewUrl] = useState('');
  const [submittingId, setSubmittingId] = useState(false);
  const [idMessage, setIdMessage] = useState('');
  const [idError, setIdError] = useState('');

  const [bookings, setBookings] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [showTopTutorAd, setShowTopTutorAd] = useState(false);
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
          subjects: Array.isArray(tp.subjects) ? tp.subjects : [],
          levels: Array.isArray(tp.levels) ? tp.levels : [],
          hourly_rate_ghs: tp.hourly_rate_ghs ?? '',
          mode: tp.mode || 'both',
          availability_notes: tp.availability_notes || '',
          is_published: Boolean(tp.is_published),
          verification_status: tp.verification_status || 'unverified',
          id_card_type: tp.id_card_type || '',
          id_card_number: tp.id_card_number || '',
          id_card_url: tp.id_card_url || '',
          top_tutor_expires_at: tp.top_tutor_expires_at || null,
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

  // Show the Top Tutor Boost advert modal 5 seconds after login if not already active
  useEffect(() => {
    const isActive =
      tutorProfile.top_tutor_expires_at &&
      new Date(tutorProfile.top_tutor_expires_at) > new Date();

    if (isActive) {
      setShowTopTutorAd(false);
      return;
    }

    const timer = setTimeout(() => {
      setShowTopTutorAd(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, [tutorProfile.top_tutor_expires_at]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage('Please choose a valid image file (JPG, PNG, or WebP).');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage('Image must be 2 MB or smaller.');
      return;
    }

    setUploadingAvatar(true);
    setMessage('');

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
      setMessage(err.message || 'Could not upload profile picture.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    if (!avatarUrl) return;
    setUploadingAvatar(true);
    setMessage('');

    try {
      const marker = '/avatars/';
      const idx = avatarUrl.indexOf(marker);
      if (idx !== -1) {
        const storagePath = avatarUrl.slice(idx + marker.length);
        await supabase.storage.from('avatars').remove([storagePath]);
      }

      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', user.id);

      if (error) throw error;

      setAvatarUrl('');
      setMessage('Profile picture removed.');
    } catch (err) {
      setMessage(err.message || 'Could not remove profile picture.');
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
      // Only check for duplicates if the tutor actually changed their number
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

  const handleIdFileSelect = (e) => {
    const file = e.target.files?.[0];
    setIdError('');
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setIdError('Please upload a valid image file (JPG, PNG, or WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setIdError('ID card photo must be 5 MB or smaller.');
      return;
    }

    setIdFile(file);
    setIdPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    setIdMessage('');
    setIdError('');

    if (!tutorProfile.id_card_type) {
      setIdError('Please select an ID Card Type.');
      return;
    }

    if (!tutorProfile.id_card_number.trim()) {
      setIdError('Please enter your ID Card Number.');
      return;
    }

    if (!idFile && !tutorProfile.id_card_url) {
      setIdError('Please upload a clear photo of your ID Card.');
      return;
    }

    setSubmittingId(true);

    try {
      let storedPath = tutorProfile.id_card_url;

      if (idFile) {
        const ext = idFile.name.split('.').pop();
        const filePath = `${user.id}/id-card-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('id-cards')
          .upload(filePath, idFile, { upsert: true });

        if (uploadError) throw uploadError;
        storedPath = filePath;
      }

      const { error: upsertError } = await supabase
        .from('tutor_profiles')
        .upsert({
          id: user.id,
          id_card_type: tutorProfile.id_card_type,
          id_card_number: tutorProfile.id_card_number.trim(),
          id_card_url: storedPath,
          verification_status: 'pending',
        });

      if (upsertError) throw upsertError;

      setTutorProfile((p) => ({
        ...p,
        id_card_url: storedPath,
        verification_status: 'pending',
      }));
      setIdFile(null);
      setIdMessage(
        'ID verification submitted! An admin will review your details and verify your account shortly.'
      );
    } catch (err) {
      setIdError(err.message || 'Could not submit ID verification.');
    } finally {
      setSubmittingId(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const { error } = await supabase.from('tutor_profiles').upsert({
      id: user.id,
      headline: tutorProfile.headline.trim(),
      bio: tutorProfile.bio.trim(),
      years_experience: Number(tutorProfile.years_experience) || 0,
      subjects: tutorProfile.subjects,
      levels: tutorProfile.levels,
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

  const hasActiveTopTutor =
    tutorProfile.top_tutor_expires_at &&
    new Date(tutorProfile.top_tutor_expires_at) > new Date();

  const handleBuyTopTutor = () => {
    setTopTutorMessage('');
    setTopTutorError('');

    const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!publicKey) {
      setTopTutorError(
        'Paystack is not configured yet. Add NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY in Vercel environment variables.'
      );
      return;
    }

    const customerEmail = (profile?.email || user?.email || '').trim();
    if (!customerEmail) {
      setTopTutorError('A valid email address is required to process payment.');
      return;
    }

    if (typeof window === 'undefined' || !window.PaystackPop) {
      setTopTutorError('Payment window is still loading. Please try again in a second.');
      return;
    }

    const reference = `GHT-TOP-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    setPayingTopTutor(true);

    const activateTopTutorBadge = async (paystackRef) => {
      try {
        const now = new Date();
        const currentExpiry =
          tutorProfile.top_tutor_expires_at &&
          new Date(tutorProfile.top_tutor_expires_at) > now
            ? new Date(tutorProfile.top_tutor_expires_at)
            : now;
        const newExpiry = new Date(
          currentExpiry.getTime() + 30 * 24 * 60 * 60 * 1000
        );

        const { error: payErr } = await supabase
          .from('top_tutor_payments')
          .insert({
            tutor_id: user.id,
            paystack_reference: paystackRef,
            amount_ghs: TOP_TUTOR_FEE_GHS,
            starts_at: now.toISOString(),
            expires_at: newExpiry.toISOString(),
          });

        if (payErr && payErr.code !== '23505') {
          throw payErr;
        }

        const { error: updateErr } = await supabase
          .from('tutor_profiles')
          .upsert({
            id: user.id,
            top_tutor_expires_at: newExpiry.toISOString(),
            is_published: true,
          });

        if (updateErr) throw updateErr;

        setTutorProfile((p) => ({
          ...p,
          top_tutor_expires_at: newExpiry.toISOString(),
          is_published: true,
        }));
        setTopTutorMessage(
          `Payment successful! Your profile is now published and your Top Tutor badge is active until ${newExpiry.toLocaleDateString()}.`
        );
      } catch (err) {
        setTopTutorError(
          err.message ||
            'Payment received, but activating the badge failed. Support ref: ' +
              paystackRef
        );
      } finally {
        setPayingTopTutor(false);
      }
    };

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
              display_name: 'Tutor ID',
              variable_name: 'tutor_id',
              value: String(user.id),
            },
            {
              display_name: 'Plan',
              variable_name: 'plan',
              value: 'top_tutor_badge_30_days',
            },
          ],
        },
        callback: function (response) {
          activateTopTutorBadge(response.reference);
        },
        onClose: function () {
          setPayingTopTutor(false);
        },
      });

      handler.openIframe();
    } catch (err) {
      setTopTutorError(err.message || 'Could not open payment window.');
      setPayingTopTutor(false);
    }
  };

  const isVerified = tutorProfile.verification_status === 'verified';
  const isPending = tutorProfile.verification_status === 'pending';
  const isRejected = tutorProfile.verification_status === 'rejected';

  return (
    <>
      <Head>
        <title>Tutor Dashboard | GH Home Tutors</title>
      </Head>
      <Script src="https://js.paystack.co/v1/inline.js" strategy="afterInteractive" />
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
                Public Directory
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
              aria-label="Mobile tutor navigation"
              className="md:hidden border-t border-slate-200 bg-white shadow-lg"
            >
              <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col gap-1 text-sm font-semibold text-slate-700">
                <Link
                  href="/tutors"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Public Directory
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
                  onClick={() => scrollToSection('incoming-requests-section')}
                  className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Incoming Requests ({bookings.length})
                </button>
                {!isVerified && (
                  <button
                    type="button"
                    onClick={() => scrollToSection('verification-section')}
                    className="text-left px-3 py-2.5 rounded-xl text-amber-800 bg-amber-50/70 hover:bg-amber-50 transition"
                  >
                    Tutor Verification
                  </button>
                )}
              </div>
            </nav>
          )}
        </header>

        <main className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            {/* Tutor Profile Section */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                <div>
                  <h1 className="text-xl font-bold">Tutor Profile</h1>
                  <p className="text-sm text-slate-500">
                    {profile.full_name} • Status:{' '}
                    <span className="capitalize font-medium">
                      {tutorProfile.verification_status}
                    </span>
                  </p>
                </div>
                <div className="sm:text-right bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 max-w-xs">
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tutorProfile.is_published}
                      onChange={(e) =>
                        setTutorProfile((p) => ({
                          ...p,
                          is_published: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    Published
                  </label>
                  <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                    {tutorProfile.is_published
                      ? 'Visible: Your profile is shown in the public tutors list.'
                      : 'Hidden: Leave unchecked to stay undiscoverable. Check this to appear in the tutors list.'}
                  </p>
                </div>
              </div>

              {message && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">
                  {message}
                </div>
              )}

              <div className="mb-6 flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={profile.full_name || 'Profile picture'}
                    className="h-16 w-16 rounded-full object-cover border border-slate-300"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xl flex items-center justify-center border border-emerald-200">
                    {(profile.full_name || 'U').charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900">
                    Profile Picture
                  </p>
                  <p className="text-xs text-slate-500 mb-2">
                    JPG, PNG, or WebP. Max 2 MB.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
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

              {/* Editable Phone Number */}
              <div className="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-sm font-semibold text-slate-900 mb-1">
                  Phone / WhatsApp Number
                </label>
                <p className="text-xs text-slate-500 mb-3">
                  Parents and students will see this number after unlocking your contact details.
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

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Headline
                  </label>
                  <input
                    type="text"
                    placeholder="Headline (e.g. WASSCE Core Maths & Physics Specialist)"
                    value={tutorProfile.headline}
                    onChange={(e) =>
                      setTutorProfile((p) => ({ ...p, headline: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Short Bio &amp; Teaching Approach
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Short bio & teaching approach..."
                    value={tutorProfile.bio}
                    onChange={(e) =>
                      setTutorProfile((p) => ({ ...p, bio: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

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

                <MultiSelectDropdown
                  label="Subjects"
                  placeholder="Select subjects you teach"
                  options={SUBJECT_OPTIONS}
                  selected={tutorProfile.subjects}
                  onChange={(nextSubjects) =>
                    setTutorProfile((p) => ({ ...p, subjects: nextSubjects }))
                  }
                />

                <MultiSelectDropdown
                  label="Levels"
                  placeholder="Select levels you teach"
                  options={LEVEL_OPTIONS}
                  selected={tutorProfile.levels}
                  onChange={(nextLevels) =>
                    setTutorProfile((p) => ({ ...p, levels: nextLevels }))
                  }
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Availability
                  </label>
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
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Tutor Profile'}
                </button>
              </form>
            </section>

            {/* Top Tutor Paid Badge Card */}
            <section className="rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50 via-white to-amber-50/40 p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      Top Tutor Badge
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 text-amber-900 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold">
                      ★ Top Tutor
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Appear <span className="font-semibold text-slate-900">first</span> in the
                    tutor directory and search results with a highlighted gold badge.
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold text-slate-900">
                    GH₵{TOP_TUTOR_FEE_GHS}
                  </p>
                  <p className="text-[11px] text-slate-500">per month (30 days)</p>
                </div>
              </div>

              {topTutorMessage && (
                <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  {topTutorMessage}
                </div>
              )}
              {topTutorError && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {topTutorError}
                </div>
              )}

              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-amber-200/70">
                <p className="text-xs text-slate-700">
                  {hasActiveTopTutor ? (
                    <>
                      Status:{' '}
                      <span className="font-bold text-emerald-700">Active</span>{' '}
                      (expires{' '}
                      <span className="font-semibold">
                        {new Date(tutorProfile.top_tutor_expires_at).toLocaleDateString()}
                      </span>
                      )
                    </>
                  ) : (
                    <>
                      Status: <span className="font-semibold text-slate-500">Not active</span>
                    </>
                  )}
                </p>

                <button
                  type="button"
                  onClick={handleBuyTopTutor}
                  disabled={payingTopTutor}
                  className="rounded-xl bg-amber-500 text-slate-950 px-5 py-2.5 text-xs font-bold hover:bg-amber-400 transition disabled:opacity-50"
                >
                  {payingTopTutor
                    ? 'Processing...'
                    : hasActiveTopTutor
                    ? `Extend +30 Days (GH₵${TOP_TUTOR_FEE_GHS})`
                    : `Get Top Tutor Badge (GH₵${TOP_TUTOR_FEE_GHS}/mo)`}
                </button>
              </div>
            </section>

            {/* Identity Verification Card */}
            {!isVerified && (
              <section
                id="verification-section"
                className={`rounded-2xl border p-6 scroll-mt-20 ${
                  isRejected
                    ? 'bg-red-50/60 border-red-300 shadow-sm'
                    : isPending
                    ? 'bg-amber-50/60 border-amber-200'
                    : 'bg-white border-amber-300 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {isRejected
                        ? 'Verification Rejected — Please Try Again'
                        : isPending
                        ? 'Verification Under Review'
                        : 'Get Verified — Upload Your ID Card'}
                    </h2>
                    <p
                      className={`text-xs mt-1 ${
                        isRejected ? 'text-red-700 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {isRejected
                        ? 'Kindly Upload your correct ID Card and try again.'
                        : isPending
                        ? 'Your ID details have been submitted. An admin will review and approve your Verified badge soon.'
                        : 'Before the admin can verify your tutor profile, please provide your ID card type, ID number, and upload a clear photo of your ID card.'}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-bold uppercase px-2.5 py-1 rounded-full ${
                      isRejected
                        ? 'bg-red-100 text-red-700'
                        : isPending
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {tutorProfile.verification_status || 'unverified'}
                  </span>
                </div>

                {idMessage && (
                  <div className="mb-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                    {idMessage}
                  </div>
                )}
                {idError && (
                  <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    {idError}
                  </div>
                )}

                <form onSubmit={handleSubmitVerification} className="space-y-4 mt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        ID Card Type
                      </label>
                      <select
                        required
                        value={tutorProfile.id_card_type}
                        onChange={(e) =>
                          setTutorProfile((p) => ({
                            ...p,
                            id_card_type: e.target.value,
                          }))
                        }
                        className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                      >
                        <option value="">Select ID type</option>
                        {ID_CARD_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        ID Card Number
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. GHA-123456789-0"
                        value={tutorProfile.id_card_number}
                        onChange={(e) =>
                          setTutorProfile((p) => ({
                            ...p,
                            id_card_number: e.target.value,
                          }))
                        }
                        className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Photo of ID Card
                    </label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300">
                      {idPreviewUrl ? (
                        <img
                          src={idPreviewUrl}
                          alt="ID card preview"
                          className="h-16 w-24 object-cover rounded-lg border border-slate-300"
                        />
                      ) : tutorProfile.id_card_url ? (
                        <div className="h-16 w-24 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-semibold flex items-center justify-center text-center px-2 border border-emerald-200">
                          ID Uploaded
                        </div>
                      ) : (
                        <div className="h-16 w-24 rounded-lg bg-slate-200 text-slate-500 text-[11px] font-medium flex items-center justify-center">
                          No Photo
                        </div>
                      )}

                      <div className="flex-1">
                        <p className="text-xs text-slate-600 mb-2">
                          JPG, PNG, or WebP. Max 5 MB. Stored securely for admin review only.
                        </p>
                        <label className="cursor-pointer inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-emerald-800 transition">
                          {idPreviewUrl || tutorProfile.id_card_url
                            ? 'Replace ID Photo'
                            : 'Upload ID Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleIdFileSelect}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingId}
                    className="bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {submittingId
                      ? 'Submitting...'
                      : isRejected
                      ? 'Resubmit for Verification'
                      : isPending
                      ? 'Update Verification Details'
                      : 'Submit for Verification'}
                  </button>
                </form>
              </section>
            )}
          </div>

          <section
            id="incoming-requests-section"
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 h-fit scroll-mt-20"
          >
            <h2 className="text-lg font-bold mb-4">
              Incoming Requests ({bookings.length})
            </h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">No lesson requests yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div key={b.id} className="border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span>
                        {b.subject} • {b.student_level}
                      </span>
                      <span className="capitalize text-emerald-700">{b.status}</span>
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
                          onClick={() => updateBookingStatus(b.id, 'completed')}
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

        <EnquiryModal
          isOpen={showEnquiryModal}
          onClose={() => setShowEnquiryModal(false)}
          user={user}
          profile={profile}
        />

        {/* Catchy Top Tutor Boost Advert Modal */}
        {showTopTutorAd && !hasActiveTopTutor && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setShowTopTutorAd(false)}
          >
            <div
              className="relative bg-white rounded-2xl border-2 border-amber-400 shadow-2xl shadow-amber-500/30 ring-4 ring-amber-300/40 max-w-md w-full p-6 text-center animate-[pulse_2.5s_ease-in-out_infinite] hover:animate-none"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowTopTutorAd(false)}
                className="absolute top-3 right-3 text-slate-400 hover:text-slate-700 text-xl leading-none font-bold px-2 py-1"
                aria-label="Close advert"
              >
                ×
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 text-slate-950 px-3 py-1 text-xs font-extrabold uppercase tracking-wide shadow-sm animate-bounce">
                ★ Boost Your Profile
              </span>

              <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
                Get Seen by 1,000s of Students &amp; Parents!
              </h2>

              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Upgrade to a <span className="font-bold text-slate-900">Top Tutor</span> for
                just <span className="font-bold text-amber-700">GH₵{TOP_TUTOR_FEE_GHS}/month</span>{' '}
                to appear <span className="font-semibold text-slate-900">first</span> in search
                results and the directory with a gold badge.
              </p>

              <button
                type="button"
                onClick={() => {
                  setShowTopTutorAd(false);
                  handleBuyTopTutor();
                }}
                disabled={payingTopTutor}
                className="mt-5 w-full rounded-xl bg-amber-500 text-slate-950 py-3 px-5 text-sm font-extrabold shadow-lg shadow-amber-500/30 hover:bg-amber-400 hover:scale-[1.02] transition-all disabled:opacity-50"
              >
                {payingTopTutor
                  ? 'Opening Paystack...'
                  : `Pay GH₵${TOP_TUTOR_FEE_GHS} & Become a Top Tutor →`}
              </button>

              <p className="mt-3 text-[11px] text-slate-400">
                Click anywhere outside this card to dismiss
              </p>
            </div>
          </div>
        )}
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
