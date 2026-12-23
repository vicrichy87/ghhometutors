import Head from 'next/head';
import Link from 'next/link';

export default function TermsAndConditions() {
  return (
    <>
      <Head>
        <title>Terms &amp; Conditions | GH Home Tutors</title>
        <meta
          name="description"
          content="Read the Terms and Conditions for using GH Home Tutors."
        />
      </Head>

      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
              <img src="/logo.png" alt="GH Home Tutors" className="h-8 w-auto" />
              <span>
                GH Home <span className="text-emerald-700">Tutors</span>
              </span>
            </Link>
            <div className="flex items-center gap-4 text-sm font-medium">
              <Link href="/privacy" className="text-slate-600 hover:text-emerald-700">
                Privacy Policy
              </Link>
              <Link href="/register" className="text-emerald-700 font-semibold hover:underline">
                Register
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">Terms &amp; Conditions</h1>
              <p className="text-sm text-slate-500 mt-1">
                Last updated: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
              <p>
                By creating an account or using GH Home Tutors, you agree to comply with these Terms &amp; Conditions and our Privacy Policy. If you do not agree, please do not register or use the platform.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">2. User Accounts &amp; Accuracy</h2>
              <p>
                You agree to provide accurate, complete, and up-to-date information during registration (including your real name, phone number, and email address). You are responsible for keeping your login credentials confidential and for all activity under your account.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">3. Tutor Verification &amp; Conduct</h2>
              <p>
                Tutors seeking a &ldquo;Verified&rdquo; badge must submit a valid government-issued ID card for administrator review. Tutors agree to conduct themselves professionally, respectfully, and honestly when interacting with students and parents. Any fraudulent, abusive, or unsafe behavior may result in immediate account suspension.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">4. Payments, Subscriptions &amp; Top Tutor Badge</h2>
              <p>
                Fees for unlocking tutor contact details (GH₵50 one-time or GH₵250/month unlimited access) and the optional Top Tutor badge (GH₵30/month) are billed through Paystack. Payments are non-refundable once the contact details are unlocked or the badge/subscription period has started.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">5. Platform Role &amp; Safety</h2>
              <p>
                GH Home Tutors provides a platform connecting parents, students, and independent tutors. While we review tutor ID cards, parents and adult learners should always exercise standard personal safety precautions when arranging in-person lessons.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">6. Account Suspension &amp; Termination</h2>
              <p>
                We reserve the right to suspend or terminate any account that violates these Terms &amp; Conditions, submits false information, or harms the safety and integrity of the platform.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">7. Contact Us</h2>
              <p>
                If you have questions about these Terms &amp; Conditions, please email us at{' '}
                <a href="mailto:info@ghhometutors.com" className="text-emerald-700 font-semibold hover:underline">
                  info@ghhometutors.com
                </a>
                .
              </p>
            </section>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-sm">
              <Link href="/privacy" className="text-emerald-700 font-semibold hover:underline">
                View Privacy Policy &rarr;
              </Link>
              <Link href="/" className="text-slate-600 hover:text-slate-900">
                Back to Home
              </Link>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
