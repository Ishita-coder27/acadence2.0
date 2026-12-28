import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// EMAIL_USER is the address the emails come from. They go out in one of two ways:
//   BREVO_API_KEY   through Brevo's web API. Works everywhere.
//   EMAIL_PASSWORD  through Gmail or Outlook. Hosts such as Render's free plan block this.
const usesBrevo = () => Boolean(process.env.BREVO_API_KEY);
export const emailConfigured = () => Boolean(process.env.EMAIL_USER && (process.env.BREVO_API_KEY || process.env.EMAIL_PASSWORD));

const SENDER_NAME = 'Acadence Learning Platform';

const sendWithBrevo = async ({ to, subject, html, text }) => {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: SENDER_NAME, email: process.env.EMAIL_USER },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (res.ok) return;
  const reason = await res.json().catch(() => ({}));
  // Brevo's reason says what to fix: a wrong key, an unconfirmed sender, or an IP address it doesn't know yet
  throw new Error(`Brevo refused the email (${res.status}): ${reason.message || reason.code || 'no reason given'}`);
};

const sendWithMailbox = async ({ to, subject, html, text }) => {
  const service = /@(outlook|hotmail)\.com$/i.test(process.env.EMAIL_USER) ? 'outlook' : 'gmail';
  const mailbox = nodemailer.createTransport({
    service,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
  });
  await mailbox.sendMail({ from: `"${SENDER_NAME}" <${process.env.EMAIL_USER}>`, to, subject, html, text });
};

const KINDS = {
  reset: {
    subject: 'Password Reset Code - Acadence',
    heading: '🔐 Password Reset Request',
    intro: 'We received a request to reset your password for your Acadence account. Use the code below to reset your password:',
    label: 'Your Reset Code:',
    outro: 'Enter this code on the password reset page to create a new password.',
  },
  verify: {
    subject: 'Verify your email - Acadence',
    heading: '✉️ Verify your email',
    intro: 'Use the code below to confirm this email address belongs to you. Once verified, you can open Codevanta, Voca AI and Resume Lab with your Acadence account.',
    label: 'Your Verification Code:',
    outro: 'Enter this code in Acadence to finish verifying your email.',
  },
};

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const sendCodeEmail = async (kind, email, code, userName) => {
  const copy = KINDS[kind];
  // For local development without a mailbox: set DEV_LOG_CODES=true.
  if (!emailConfigured()) {
    if (process.env.DEV_LOG_CODES === 'true' && process.env.NODE_ENV !== 'production') {
      console.log(`[dev] ${kind} code for ${email}: ${code}`);
      return { success: true };
    }
    throw new Error('Email is not set up on this server (EMAIL_USER and BREVO_API_KEY)');
  }

  try {
    const message = {
      to: email,
      subject: copy.subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 20px auto;
              background: white;
              border-radius: 10px;
              overflow: hidden;
              box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            }
            .header {
              background: linear-gradient(135deg, #9333EA 0%, #A855F7 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .content {
              padding: 30px;
            }
            .reset-code {
              background: #f8f9fa;
              border: 2px dashed #9333EA;
              border-radius: 8px;
              padding: 20px;
              text-align: center;
              margin: 20px 0;
            }
            .code {
              font-size: 32px;
              font-weight: bold;
              color: #9333EA;
              letter-spacing: 5px;
              font-family: monospace;
            }
            .footer {
              background: #f8f9fa;
              padding: 20px;
              text-align: center;
              color: #666;
              font-size: 12px;
            }
            .warning {
              background: #fff3cd;
              border-left: 4px solid #ffc107;
              padding: 15px;
              margin: 20px 0;
              border-radius: 4px;
            }
            .button {
              display: inline-block;
              background: linear-gradient(135deg, #9333EA 0%, #A855F7 100%);
              color: white;
              padding: 12px 30px;
              text-decoration: none;
              border-radius: 5px;
              margin: 10px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${copy.heading}</h1>
            </div>
            <div class="content">
              <p>Hello ${escapeHtml(userName || 'User')},</p>
              <p>${copy.intro}</p>
              
              <div class="reset-code">
                <p style="margin: 0 0 10px 0; color: #666;">${copy.label}</p>
                <div class="code">${code}</div>
              </div>

              <div class="warning">
                <strong>⚠️ Important:</strong>
                <ul style="margin: 10px 0;">
                  <li>This code will expire in <strong>15 minutes</strong></li>
                  <li>If you didn't request this, please ignore this email</li>
                  <li>Never share this code with anyone</li>
                </ul>
              </div>

              <p style="margin-top: 30px;">${copy.outro}</p>
              
              <p style="margin-top: 30px; color: #666;">
                Best regards,<br>
                <strong>The Acadence Team</strong>
              </p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply to this message.</p>
              <p>&copy; ${new Date().getFullYear()} Acadence Learning Platform. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
Hello ${userName || 'User'},

${copy.intro}

${copy.label} ${code}

This code will expire in 15 minutes.

If you didn't request this, please ignore this email.

Best regards,
The Acadence Team
      `,
    };

    await (usesBrevo() ? sendWithBrevo(message) : sendWithMailbox(message));
    return { success: true };
  } catch (error) {
    console.error(`Could not send the ${kind} email:`, error.message);
    throw error;
  }
};

export const sendPasswordResetEmail = (email, code, name) => sendCodeEmail('reset', email, code, name);
export const sendVerificationEmail = (email, code, name) => sendCodeEmail('verify', email, code, name);
