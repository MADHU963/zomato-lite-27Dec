import nodemailer from 'nodemailer';
import { cleanMobile } from './account.ts';

/** `test`: nothing was sent, and the code may be shown on screen, clearly marked. */
export type Delivery = 'sent' | 'test' | 'unavailable';

const env = process.env;
const post = async (url: string, authorization: string, type: string, body: string) => {
  const response = await fetch(url, { method: 'POST', headers: { Authorization: authorization, 'Content-Type': type }, body, signal: AbortSignal.timeout(10_000) });
  // The provider's reply can quote the message, so only the status is logged.
  if (!response.ok) console.error('OTP provider refused the message:', response.status);
  return response.ok;
};

const canResend = () => Boolean(env.RESEND_API_KEY && env.OTP_EMAIL_FROM);
// Google shows app passwords in groups of four, with spaces that aren't part of them.
const gmailPassword = () => (env.GMAIL_APP_PASSWORD ?? '').replace(/\s/g, '');
// Anything but 16 letters isn't an app password. Gmail would refuse it and block every sign-up, so it counts as not set up.
const canGmail = () => Boolean(env.GMAIL_USER) && /^[a-z]{16}$/i.test(gmailPassword());
const canEmail = () => canResend() || canGmail();
const canText = () => Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM);

async function viaGmail(to: string, subject: string, text: string) {
  const user = env.GMAIL_USER!.trim();
  const pass = gmailPassword();
  const transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 10_000 });
  try {
    await transport.sendMail({ from: { name: 'BiteBee', address: user }, to: { name: '', address: to }, subject, text });
    return true;
  } catch (e) {
    // The full error can name the customer, so only its code is logged.
    console.error('Gmail refused the message:', (e as { code?: string }).code ?? 'unknown');
    return false;
  } finally {
    transport.close();
  }
}

/** How a code for this contact would travel. A connected provider always wins over test mode. */
export function channelFor(contact: string): 'provider' | 'test' | 'none' {
  if (cleanMobile(contact) ? canText() : canEmail()) return 'provider';
  return env.OTP_TEST_MODE === '1' ? 'test' : 'none';
}

export async function deliver(contact: string, code: string): Promise<Delivery> {
  const channel = channelFor(contact);
  if (channel !== 'provider') return channel === 'test' ? 'test' : 'unavailable';
  const subject = 'Your BiteBee code';
  const text = `${code} is your BiteBee code. It works once and expires in 5 minutes. Never share it.`;
  const sent = cleanMobile(contact)
    ? await post(
        `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
        `Basic ${Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64')}`,
        'application/x-www-form-urlencoded',
        new URLSearchParams({ To: `+91${contact}`, From: env.TWILIO_FROM!, Body: text }).toString(),
      ).catch(() => false)
    : canResend()
      ? await post('https://api.resend.com/emails', `Bearer ${env.RESEND_API_KEY}`, 'application/json', JSON.stringify({ from: env.OTP_EMAIL_FROM, to: [contact], subject, text })).catch(() => false)
      : await viaGmail(contact, subject, text);
  return sent ? 'sent' : 'unavailable';
}
