// Sends the sign-in link. In local development (no RESEND_API_KEY) the link is printed to the
// terminal instead. It is never printed in production.
import { Resend } from 'resend';
import { isProd } from './http.js';

export async function sendLoginEmail(to, link) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (isProd()) throw new Error('RESEND_API_KEY is not configured');
    console.log(`\n[dev] Sign-in link for ${to}:\n${link}\n`);
    return;
  }
  const from = process.env.MAIL_FROM || 'Ramya Vasudevan <login@send.ramyavasudevan.com>';
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from,
    to,
    subject: 'Your sign-in link for ramyavasudevan.com',
    text: `Open this link to sign in (valid for 15 minutes, works once):\n\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
    html: `<p>Open this link to sign in. It is valid for 15 minutes and works once.</p>
<p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#b5303f;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">Sign in to ramyavasudevan.com</a></p>
<p style="color:#666;font-size:13px">If you did not ask for this, you can ignore this email.</p>`,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}
