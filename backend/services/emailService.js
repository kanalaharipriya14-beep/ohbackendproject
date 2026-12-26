const nodemailer = require('nodemailer');

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const isResendConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

const isSmtpConfigured = () =>
  Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.EMAIL_FROM
  );

const isEmailConfigured = () => isResendConfigured() || isSmtpConfigured();

const sendViaResend = async ({ to, subject, html, text }) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject,
        html,
        text,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Resend API error (HTTP ${res.status}): ${errText.slice(0, 200)}`);
    }
    return true;
  } finally {
    clearTimeout(timeout);
  }
};

const sendViaSmtp = async ({ to, subject, html, text }) => {
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure =
    process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === 'true' : port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 10000,
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });
  return true;
};

/**
 * Sends a password reset email without ever logging the reset token.
 */
const sendPasswordResetEmail = async ({ to, name, resetUrl, expiresInMinutes = 15 }) => {
  const safeName = escapeHtml(name || 'there');
  const safeUrl = escapeHtml(resetUrl);
  const subject = 'OpportunityHub — Password Reset Request';
  const text = [
    `Hi ${name || 'there'},`,
    '',
    'We received a request to reset your OpportunityHub password.',
    `Use the link below within ${expiresInMinutes} minutes to set a new password:`,
    resetUrl,
    '',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b;">
      <h2 style="color: #6d28d9;">Reset Your OpportunityHub Password</h2>
      <p>Hi ${safeName},</p>
      <p>We received a request to reset your OpportunityHub password. This link expires in <strong>${expiresInMinutes} minutes</strong> and can only be used once.</p>
      <p style="margin: 24px 0;">
        <a href="${safeUrl}" style="background:#6d28d9;color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600;">
          Reset Password
        </a>
      </p>
      <p style="font-size:12px;color:#64748b;">If the button doesn’t work, paste this URL into your browser:<br />${safeUrl}</p>
      <p style="font-size:12px;color:#64748b;">If you did not request a password reset, please ignore this email.</p>
    </div>
  `;

  if (isResendConfigured()) {
    await sendViaResend({ to, subject, html, text });
    return { delivered: true, provider: 'resend' };
  }

  if (isSmtpConfigured()) {
    await sendViaSmtp({ to, subject, html, text });
    return { delivered: true, provider: 'smtp' };
  }

  return { delivered: false, provider: null };
};

module.exports = {
  isEmailConfigured,
  isResendConfigured,
  isSmtpConfigured,
  sendPasswordResetEmail,
};
