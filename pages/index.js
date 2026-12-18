import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';

const SUBJECTS = [
  { name: 'Core & Elective Maths', tag: 'JHS / SHS / WASSCE' },
  { name: 'Integrated Science', tag: 'Primary / JHS' },
  { name: 'Physics & Chemistry', tag: 'SHS / IGCSE / IB' },
  { name: 'English Language', tag: 'All Levels' },
  { name: 'French & Languages', tag: 'Primary / SHS' },
  { name: 'ICT & Coding', tag: 'Kids to University' },
  { name: 'Accounting & Economics', tag: 'SHS / Business' },
  { name: 'Early Reading & Phonics', tag: 'KG / Lower Primary' },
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
  },
];

export default function Home() {
  const router = useRouter();
  const [subjectQuery, setSubjectQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');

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

      <div className="min-h-screen bg-[#FAF9F6] text-slate-900 font-sans antialiased">
        {/* Navigation */}
        <header className="sticky top-0 z-40 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 group">
              <img
                src="/logo.png"
                alt="GH Home Tutors"
                className="h-10 w-auto object-contain"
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
              <Link
                href="/register?role=tutor"
                className="hover:text-emerald-700 transition"
              >
                Become a Tutor
              </Link>
            </nav>

            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="hidden sm:inline-flex text-sm font-semibold text-slate-700 hover:text-slate-900 px-3 py-2 transition"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
              >
                Get Started
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1.5 text-xs font-semibold text-emerald-800 mb-6">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Trusted Private Tuition Across Ghana
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
                Personalized home tutoring for{' '}
                <span className="text-emerald-700">confident learners.</span>
              </h1>

              <p className="mt-6 text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                Book vetted, experienced educators for in-person or online lessons across Accra, Kumasi, Takoradi, and beyond — covering GES, BECE, WASSCE, IGCSE, and IB.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-10 bg-white p-2 rounded-2xl shadow-lg shadow-slate-200/70 border border-slate-200 flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto"
              >
                <div className="flex-1 flex items-center px-4 py-2.5 border-b sm:border-b-0 sm:border-r border-slate-200">
                  <svg
                    className="w-5 h-5 text-slate-400 mr-3 shrink-0"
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
                    placeholder="Subject (e.g. Maths, Physics)"
                    className="w-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none bg-transparent"
                  />
                </div>

                <div className="flex-1 flex items-center px-4 py-2.5">
                  <svg
                    className="w-5 h-5 text-slate-400 mr-3 shrink-0"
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
                  className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm px-7 py-3.5 rounded-xl transition shrink-0"
                >
                  Find Tutors
                </button>
              </form>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-slate-500">
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  ID-Verified Educators
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  In-Home &amp; Online Options
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  GES, Cambridge &amp; IB
                </span>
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
                  className={`flex flex-col justify-between rounded-2xl border bg-[#FAF9F6] p-8 transition duration-200 ${item.accent}`}
                >
                  <div>
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${item.badge}`}
                    >
                      {item.title}
                    </span>
                    <h3 className="mt-5 text-xl font-bold text-slate-900">
                      {item.subtitle}
                    </h3>
                    <ul className="mt-6 space-y-3 text-sm text-slate-600">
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

                  <Link
                    href={`/register?role=${item.id}`}
                    className="mt-8 inline-flex items-center justify-center w-full rounded-xl bg-white border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition"
                  >
                    {item.cta}
                  </Link>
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
                  className="group rounded-2xl bg-white border border-slate-200 p-6 hover:border-emerald-500 hover:shadow-md transition"
                >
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
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Ready to get started with GH Home Tutors?
            </h2>
            <p className="mt-4 text-slate-300 max-w-xl mx-auto text-base sm:text-lg">
              Create your free account in under two minutes as a parent, student, or tutor.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-emerald-600 px-8 py-3.5 text-sm font-semibold text-white hover:bg-emerald-500 transition"
              >
                Create Free Account
              </Link>
              <Link
                href="/tutors"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-white/10 border border-white/20 px-8 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition"
              >
                Browse Tutor Directory
              </Link>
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
    </>
  );
}
