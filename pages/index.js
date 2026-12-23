import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';

const SUBJECTS = [
  { name: 'Core & Elective Maths', tag: 'JHS / SHS / WASSCE', icon: '∑' },
  { name: 'Integrated Science', tag: 'Primary / JHS', icon: '⚗️' },
  { name: 'Physics & Chemistry', tag: 'SHS / IGCSE / IB', icon: '⚛️' },
  { name: 'English Language', tag: 'All Levels', icon: '📘' },
  { name: 'French & Languages', tag: 'Primary / SHS', icon: '🌍' },
  { name: 'ICT & Coding', tag: 'Kids to University', icon: '💻' },
  { name: 'Accounting & Economics', tag: 'SHS / Business', icon: '📊' },
  { name: 'Early Reading & Phonics', tag: 'KG / Lower Primary', icon: '✨' },
  { name: 'Remedial', tag: 'NOV/DEC & Exam Prep', icon: '📝' },
  { name: 'Vocational Training', tag: 'Practical & Technical Skills', icon: '🛠️' },
  { name: 'Islamic Studies', tag: 'All Levels', icon: '☪️' },
  { name: 'Arabic Language', tag: 'Beginner to Advanced', icon: '📖' },
];

const ROLES = [
  {
    id: 'parent',
    title: 'For Parents',
    subtitle: 'Find safe, vetted educators for your children.',
    perks: [
      'Browse verified tutors by neighborhood & subject',
      'Choose in-home lessons or live online sessions',
      'Manage bookings for multiple children in one dashboard',
    ],
    cta: 'Find a Tutor for My Child',
    accent: 'border-emerald-200 hover:border-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700',
    image:
      'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'student',
    title: 'For Students',
    subtitle: 'Prepare for BECE, WASSCE, IGCSE, or university.',
    perks: [
      'Get 1-on-1 help tailored to your exact syllabus',
      'Schedule flexible revision sessions before exams',
      'Track upcoming lessons and tutor feedback',
    ],
    cta: 'Join as a Student',
    accent: 'border-slate-200 hover:border-slate-900',
    badge: 'bg-slate-100 text-slate-700',
    image:
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'tutor',
    title: 'For Tutors',
    subtitle: 'Turn your teaching expertise into steady income.',
    perks: [
      'Set your own hourly rate in GHS and availability',
      'Receive direct lesson requests from nearby families',
      'Build credibility with a verified tutor badge',
    ],
    cta: 'Apply to Teach',
    accent: 'border-amber-200 hover:border-amber-500',
    badge: 'bg-amber-50 text-amber-800',
    image:
      'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
  },
];

export default function Home() {
  const router = useRouter();
  const [subjectQuery, setSubjectQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Enquiries & Complaints form state
  const [enquiryForm, setEnquiryForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    type: 'enquiry',
    subject: '',
    message: '',
  });
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState('');
  const [enquiryError, setEnquiryError] = useState('');

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    setEnquiryError('');
    setEnquirySuccess('');
    setSubmittingEnquiry(true);

    try {
      const { error } = await supabase.from('enquiries').insert({
        full_name: enquiryForm.full_name.trim(),
        email: enquiryForm.email.trim(),
        phone: enquiryForm.phone.trim() || null,
        type: enquiryForm.type,
        subject: enquiryForm.subject.trim() || null,
        message: enquiryForm.message.trim(),
        status: 'open',
      });

      if (error) throw error;

      setEnquiryForm({
        full_name: '',
        email: '',
        phone: '',
        type: 'enquiry',
        subject: '',
        message: '',
      });
      setEnquirySuccess(
        'Thank you! Your message has been received. Our team will get back to you shortly.'
      );
    } catch (err) {
      setEnquiryError(
        err.message || 'Could not send your message. Please try again.'
      );
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (subjectQuery.trim()) params.set('subject', subjectQuery.trim());
    if (locationQuery.trim()) params.set('location', locationQuery.trim());
    router.push(`/tutors${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <>
      <Head>
        <title>GH Home Tutors | Vetted Private Tutors Across Ghana</title>
        <meta
          name="description"
          content="Connect with verified home and online tutors in Accra, Kumasi, Takoradi, and across Ghana for Primary, JHS, SHS, WASSCE, IGCSE, and university lessons."
        />
      </Head>

      <div className="min-h-screen bg-[#FAF9F6] text-slate-900 font-sans antialiased overflow-x-hidden">
        {/* Navigation */}
        <header className="sticky top-0 z-40 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 group">
              <img
                src="/logo.png"
                alt="GH Home Tutors"
                className="h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
              />
              <span className="text-lg font-bold tracking-tight text-slate-900">
                GH Home <span className="text-emerald-700">Tutors</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
              <Link href="/tutors" className="hover:text-slate-900 transition">
                Browse Tutors
              </Link>
              <a href="#roles" className="hover:text-slate-900 transition">
                How It Works
              </a>
              <a href="#subjects" className="hover:text-slate-900 transition">
                Subjects
              </a>
              <a href="#contact" className="hover:text-slate-900 transition">
                Contact
              </a>
              <Link
                href="/register?role=tutor"
                className="hover:text-emerald-700 transition"
              >
                Become a Tutor
              </Link>
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/login"
                className="hidden md:inline-flex text-sm font-semibold text-slate-700 hover:text-slate-900 px-2.5 sm:px-3 py-2 transition whitespace-nowrap"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-full bg-slate-900 px-3.5 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 hover:-translate-y-0.5 transition-all whitespace-nowrap"
              >
                Get Started
              </Link>

              {/* Mobile Hamburger Menu Button (3 horizontal lines) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                className="md:hidden inline-flex items-center justify-center p-2 rounded-xl text-slate-700 hover:bg-slate-200/70 transition"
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

          {/* Mobile Dropdown Menu */}
          {mobileMenuOpen && (
            <nav
              aria-label="Mobile navigation"
              className="md:hidden border-t border-slate-200/70 bg-white shadow-lg"
            >
              <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-1 text-sm font-semibold text-slate-700">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl text-emerald-700 bg-emerald-50/70 hover:bg-emerald-50 transition"
                >
                  Home
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Register
                </Link>
                <a
                  href="#contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 transition"
                >
                  Contact
                </a>
              </div>
            </nav>
          )}
        </header>

        {/* Split Hero Section with Visuals & Subtle Motion */}
        <section className="relative pt-14 pb-20 lg:pt-20 lg:pb-28 overflow-hidden">
          {/* Ambient soft blobs */}
          <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl animate-blob" />
          <div className="pointer-events-none absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-amber-100/60 blur-3xl animate-blob-delayed" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              {/* Left Copy + Search */}
              <div className="lg:col-span-6 animate-fade-up">
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1.5 text-xs font-semibold text-emerald-800 mb-6">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                  </span>
                  Trusted Private Tuition Across Ghana
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                  Personalized home tutoring for{' '}
                  <span className="text-emerald-700">confident learners.</span>
                </h1>

                <p className="mt-6 text-lg text-slate-600 leading-relaxed max-w-xl">
                  Book vetted, experienced educators for in-person or online lessons across Accra, Kumasi, Takoradi, and beyond — covering GES, BECE, WASSCE, IGCSE, and IB.
                </p>

                {/* Search Bar */}
                <form
                  onSubmit={handleSearch}
                  className="mt-8 bg-white p-2 rounded-2xl shadow-lg shadow-slate-200/80 border border-slate-200 flex flex-col sm:flex-row gap-2"
                >
                  <div className="flex-1 flex items-center px-3 py-2.5 border-b sm:border-b-0 sm:border-r border-slate-200">
                    <svg
                      className="w-5 h-5 text-slate-400 mr-2.5 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                    <input
                      type="text"
                      value={subjectQuery}
                      onChange={(e) => setSubjectQuery(e.target.value)}
                      placeholder="Subject (e.g. Maths)"
                      className="w-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none bg-transparent"
                    />
                  </div>

                  <div className="flex-1 flex items-center px-3 py-2.5">
                    <svg
                      className="w-5 h-5 text-slate-400 mr-2.5 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      placeholder="Location (e.g. East Legon)"
                      className="w-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none bg-transparent"
                    />
                  </div>

                  <button
                    type="submit"
                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm px-6 py-3.5 rounded-xl transition-all hover:shadow-md shrink-0"
                  >
                    Find Tutors
                  </button>
                </form>

                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    ID-Verified Tutors
                  </span>
                  <span className="flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    In-Home &amp; Online
                  </span>
                  <span className="flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    GES, Cambridge &amp; IB
                  </span>
                </div>
              </div>

              {/* Right Visual / Hero Photo Collage */}
              <div className="lg:col-span-6 relative animate-fade-up-delayed">
                <div className="relative mx-auto max-w-lg lg:max-w-none">
                  {/* Decorative dotted frame */}
                  <div className="absolute -bottom-6 -right-6 h-full w-full rounded-3xl border-2 border-dashed border-emerald-200 hidden sm:block" />

                  <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-slate-300/60 border border-white aspect-[4/3]">
                    <img
                      src="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1000&q=80"
                      alt="Home tutoring session"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/30 via-transparent to-transparent" />
                  </div>

                  {/* Floating Card 1 */}
                  <div className="hidden sm:flex items-center gap-3 absolute -left-6 top-10 bg-white/95 backdrop-blur rounded-2xl shadow-xl border border-slate-100 px-4 py-3 animate-float">
                    <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                      4.9
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Parent Rating</p>
                      <p className="text-[11px] text-slate-500">★★★★★ Verified reviews</p>
                    </div>
                  </div>

                  {/* Floating Card 2 */}
                  <div className="hidden sm:flex items-center gap-3 absolute -right-4 bottom-8 bg-white/95 backdrop-blur rounded-2xl shadow-xl border border-slate-100 px-4 py-3 animate-float-slow">
                    <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Background Checked</p>
                      <p className="text-[11px] text-slate-500">Safe in-home learning</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Role Selection Section */}
        <section id="roles" className="py-20 bg-white border-y border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-14">
              <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
                Built for Everyone
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                One platform, tailored to your role.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {ROLES.map((item) => (
                <div
                  key={item.id}
                  className={`group flex flex-col justify-between rounded-2xl border bg-[#FAF9F6] overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${item.accent}`}
                >
                  <div>
                    <div className="h-44 w-full overflow-hidden bg-slate-200">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-7 pb-0">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${item.badge}`}
                      >
                        {item.title}
                      </span>
                      <h3 className="mt-4 text-xl font-bold text-slate-900">
                        {item.subtitle}
                      </h3>
                      <ul className="mt-5 space-y-3 text-sm text-slate-600">
                        {item.perks.map((perk) => (
                          <li key={perk} className="flex items-start gap-2.5">
                            <svg
                              className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2.5}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-7">
                    <Link
                      href={`/register?role=${item.id}`}
                      className="inline-flex items-center justify-center w-full rounded-xl bg-white border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors"
                    >
                      {item.cta}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Subjects */}
        <section id="subjects" className="py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
                  Curriculum Coverage
                </p>
                <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                  Explore popular subjects
                </h2>
              </div>
              <Link
                href="/tutors"
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-900 transition"
              >
                View all tutors &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SUBJECTS.map((subject) => (
                <Link
                  key={subject.name}
                  href={`/tutors?subject=${encodeURIComponent(subject.name)}`}
                  className="group rounded-2xl bg-white border border-slate-200 p-6 hover:border-emerald-500 hover:-translate-y-1 hover:shadow-lg transition-all duration-200"
                >
                  <div className="h-11 w-11 rounded-xl bg-emerald-50 flex items-center justify-center text-xl mb-4 transition-transform duration-200 group-hover:scale-110">
                    {subject.icon}
                  </div>
                  <h3 className="font-bold text-slate-900 group-hover:text-emerald-700 transition">
                    {subject.name}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium text-slate-500">
                    {subject.tag}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto rounded-3xl bg-slate-900 px-8 py-14 sm:px-14 sm:py-16 text-center text-white relative overflow-hidden">
            <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-600/30 blur-3xl" />
            <div className="relative">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Ready to get started with GH Home Tutors?
              </h2>
              <p className="mt-4 text-slate-300 max-w-xl mx-auto text-base sm:text-lg">
                Create your free account in under two minutes as a parent, student, or tutor.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-emerald-600 px-8 py-3.5 text-sm font-semibold text-white hover:bg-emerald-500 hover:-translate-y-0.5 transition-all"
                >
                  Create Free Account
                </Link>
                <Link
                  href="/tutors"
                  className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-white/10 border border-white/20 px-8 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-all"
                >
                  Browse Tutor Directory
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Enquiries & Complaints Section */}
        <section id="contact" className="py-20 bg-white border-t border-slate-200/70">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
                Support &amp; Feedback
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                Enquiries &amp; Complaints
              </h2>
              <p className="mt-3 text-slate-600 text-sm sm:text-base">
                Have a question about tutoring, payments, or a concern to report? Send us a message and we will respond promptly.
              </p>
            </div>

            <div className="bg-[#FAF9F6] rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              {enquirySuccess && (
                <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
                  {enquirySuccess}
                </div>
              )}
              {enquiryError && (
                <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {enquiryError}
                </div>
              )}

              <form onSubmit={handleEnquirySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Your full name"
                      value={enquiryForm.full_name}
                      onChange={(e) =>
                        setEnquiryForm((f) => ({ ...f, full_name: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={enquiryForm.email}
                      onChange={(e) =>
                        setEnquiryForm((f) => ({ ...f, email: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 0240000000"
                      value={enquiryForm.phone}
                      onChange={(e) =>
                        setEnquiryForm((f) => ({ ...f, phone: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Type *
                    </label>
                    <select
                      value={enquiryForm.type}
                      onChange={(e) =>
                        setEnquiryForm((f) => ({ ...f, type: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                    >
                      <option value="enquiry">General Enquiry</option>
                      <option value="complaint">Complaint / Issue</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    placeholder="Brief subject (e.g. Help finding a Maths tutor)"
                    value={enquiryForm.subject}
                    onChange={(e) =>
                      setEnquiryForm((f) => ({ ...f, subject: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Write your enquiry or complaint in detail..."
                    value={enquiryForm.message}
                    onChange={(e) =>
                      setEnquiryForm((f) => ({ ...f, message: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingEnquiry}
                  className="w-full sm:w-auto bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm px-8 py-3 rounded-xl transition disabled:opacity-50"
                >
                  {submittingEnquiry ? 'Sending...' : 'Submit Message'}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="GH Home Tutors" className="h-8 w-auto" />
              <span className="text-sm font-bold text-slate-900">
                GH Home Tutors
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
              <Link href="/tutors" className="hover:text-slate-900">Find Tutors</Link>
              <Link href="/register?role=tutor" className="hover:text-slate-900">Become a Tutor</Link>
              <Link href="/login" className="hover:text-slate-900">Log In</Link>
            </div>
            <p className="text-xs text-slate-400">
              &copy; {new Date().getFullYear()} GH Home Tutors. All rights reserved.
            </p>
          </div>
        </footer>
      </div>

      {/* Custom subtle CSS animations */}
      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes blob {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(18px, -14px) scale(1.05); }
        }
        .animate-float {
          animation: float 5s ease-in-out infinite;
        }
        .animate-float-slow {
          animation: float 6.5s ease-in-out infinite;
          animation-delay: 1s;
        }
        .animate-fade-up {
          animation: fadeUp 0.7s ease-out both;
        }
        .animate-fade-up-delayed {
          animation: fadeUp 0.8s ease-out 0.15s both;
        }
        .animate-blob {
          animation: blob 10s ease-in-out infinite;
        }
        .animate-blob-delayed {
          animation: blob 12s ease-in-out infinite reverse;
        }
      `}</style>
    </>
  );
}
