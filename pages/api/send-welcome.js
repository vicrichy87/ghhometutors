export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, fullName, role } = req.body || {};

  if (!email || !fullName) {
    return res.status(400).json({ error: 'Email and full name are required.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'RESEND_API_KEY is not configured.' });
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'GH Home Tutors <info@ghhometutors.com>',
        to: [email],
        subject: 'Welcome to GH Home Tutors!',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
            <h2 style="color: #047857;">Welcome to GH Home Tutors, ${fullName}!</h2>
            <p>Your <strong>${role || 'member'}</strong> account has been created successfully.</p>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin: 16px 0;">
              <p style="margin: 0;"><strong>Login Email:</strong> ${email}</p>
              <p style="margin: 6px 0 0; font-size: 13px; color: #64748b;">
                For your security, we do not send your password via email.
              </p>
            </div>
            <p>
              <a href="https://ghhometutors.com/login"
                 style="display: inline-block; background: #047857; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;">
                Log in to Your Dashboard
              </a>
            </p>
            <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
              Need help? Reply to this email or contact us at info@ghhometutors.com.
            </p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText });
    }

    return res.status(200).json({ sent: true });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to send email.' });
  }
}
