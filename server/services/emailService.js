const nodemailer = require('nodemailer');
const ApiError = require('../utils/ApiError');

let cachedTransport;

function isConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

function fromAddress() {
  return process.env.MAIL_FROM || 'LegalHelp <noreply@legalhelp.local>';
}

function notConfiguredError() {
  return new ApiError(
    503,
    'Email is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD and MAIL_FROM.',
    undefined,
    'EMAIL_NOT_CONFIGURED'
  );
}

function createTransport() {
  if (isConfigured()) {
    const port = Number(process.env.SMTP_PORT) || 587;
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }

  if (process.env.NODE_ENV === 'production') {
    throw notConfiguredError();
  }

  return nodemailer.createTransport({ jsonTransport: true });
}

function getTransport() {
  if (!cachedTransport) {
    cachedTransport = createTransport();
  }
  return cachedTransport;
}

function resetTransport() {
  cachedTransport = null;
}

function passwordResetText(otp, expiresInMinutes) {
  return [
    'Hello,',
    '',
    'We received a request to reset the password for your LegalHelp account.',
    '',
    `Your verification code is: ${otp}`,
    '',
    `This code will expire in ${expiresInMinutes} minutes.`,
    '',
    'If you did not request a password reset, you can safely ignore this email.',
    '',
    'For security reasons, never share this verification code with anyone.',
    '',
    'Regards,',
    'LegalHelp',
    'Secure Legal Practice Management',
  ].join('\n');
}

function passwordResetHtml(otp, expiresInMinutes) {
  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#0b0b0b;font-family:Georgia,'Times New Roman',serif;color:#f5f5f5;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0b0b;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#141413;border:1px solid rgba(212,168,67,0.28);border-radius:12px;">
            <tr>
              <td style="padding:28px 32px 8px;color:#d4a843;font-size:13px;letter-spacing:0.16em;text-transform:uppercase;">
                LegalHelp
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0;font-size:22px;font-weight:600;letter-spacing:-0.02em;">
                Password reset verification
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 0;font-size:15px;line-height:1.55;color:#cfc9bc;font-family:Arial,Helvetica,sans-serif;">
                We received a request to reset the password for your LegalHelp account.
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 8px;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#cfc9bc;">
                Your verification code is
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:8px 32px 16px;">
                <div style="display:inline-block;padding:14px 28px;border:1px solid rgba(212,168,67,0.45);border-radius:8px;background:#1b1810;color:#f3d27a;font-size:28px;letter-spacing:0.28em;font-family:Consolas,'Courier New',monospace;">
                  ${otp}
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#cfc9bc;">
                This code will expire in ${expiresInMinutes} minutes.
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 28px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.55;color:#9a9488;">
                If you did not request a password reset, you can safely ignore this email.
                For security reasons, never share this verification code with anyone.
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 28px;border-top:1px solid rgba(255,255,255,0.06);font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#8a8478;">
                <p style="margin:18px 0 0;">Regards,<br/>LegalHelp<br/>Secure Legal Practice Management</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendMail({ to, subject, text, html }) {
  const transport = getTransport();
  return transport.sendMail({
    from: fromAddress(),
    to,
    subject,
    text,
    html,
  });
}

/**
 * Sends a password-reset OTP. In development without SMTP, the OTP is logged
 * to the server console so the flow can be tested locally. The OTP is never
 * returned to the API caller.
 */
async function sendPasswordResetOtp({ to, otp, expiresInMinutes = 10 }) {
  const subject = 'LegalHelp Password Reset Verification';
  const text = passwordResetText(otp, expiresInMinutes);
  const html = passwordResetHtml(otp, expiresInMinutes);

  if (!isConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw notConfiguredError();
    }
    console.info(`[email] SMTP is not configured. Development OTP for ${to}: ${otp}`);
    return { sent: false, skipped: true };
  }

  await sendMail({ to, subject, text, html });
  return { sent: true };
}

module.exports = {
  isConfigured,
  sendMail,
  sendPasswordResetOtp,
  resetTransport,
};
