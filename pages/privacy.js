import Head from 'next/head';
import Link from 'next/link';

export default function PrivacyPolicy() {
  return (
    <>
      <Head>
        <title>Privacy Policy | GH Home Tutors</title>
        <meta
          name="description"
          content="Read how GH Home Tutors collects, uses, and protects your personal information."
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
              <Link href="/terms" className="text-slate-600 hover:text-emerald-700">
                Terms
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
              <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
              <p className="text-sm text-slate-500 mt-1">
                Last updated: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">1. Information We Collect</h2>
              <p>
                When you register or use GH Home Tutors, we collect personal information you provide directly, including your full name, email address, phone number, sex, date of birth, city, address/landmark, account role (parent, student, or tutor), and profile photo. For tutors applying for verification, we also collect ID card type, ID card number, and an uploaded photo of a valid government-issued ID card.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">2. How We Use Your Information</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>To create and manage your account and dashboard.</li>
                <li>To connect parents and students with suitable home or online tutors.</li>
                <li>To verify tutor identities and maintain platform trust and safety.</li>
                <li>To process payments (such as contact unlocks, subscriptions, and Top Tutor badges) securely via Paystack.</li>
                <li>To respond to enquiries, complaints, and support requests.</li>
              </ul>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">3. How We Protect Your Data</h2>
              <p>
                We store your data using secure cloud infrastructure and restrict access to sensitive information. Tutor ID card photos are stored in a private bucket accessible only to the tutor and authorized platform administrators. Tutor phone numbers and email addresses are hidden from the public directory unless unlocked through an authorized payment or subscription.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">4. Payments</h2>
              <p>
                All payments on GH Home Tutors are processed by Paystack. We do not store your full debit/credit card details or Mobile Money PIN on our servers.
              </p>
            </section>

            <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-lg font-bold text-slate-900">5. Your Rights &amp; Contact</h2>
              <p>
                You may update your profile details at any time from your dashboard. If you would like to request access to, correction of, or deletion of your personal data, please contact us at{' '}
                <a href="mailto:info@ghhometutors.com" className="text-emerald-700 font-semibold hover:underline">
                  info@ghhometutors.com
                </a>
                .
              </p>
            </section>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-sm">
              <Link href="/terms" className="text-emerald-700 font-semibold hover:underline">
                View Terms &amp; Conditions &rarr;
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
