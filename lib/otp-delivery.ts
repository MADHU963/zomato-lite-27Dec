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

const canEmail = () => Boolean(env.RESEND_API_KEY && env.OTP_EMAIL_FROM);
const canText = () => Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM);

/** How a code for this contact would travel. A connected provider always wins over test mode. */
export function channelFor(contact: string): 'provider' | 'test' | 'none' {
  if (cleanMobile(contact) ? canText() : canEmail()) return 'provider';
  return env.OTP_TEST_MODE === '1' ? 'test' : 'none';
}

export async function deliver(contact: string, code: string): Promise<Delivery> {
  const channel = channelFor(contact);
  if (channel !== 'provider') return channel === 'test' ? 'test' : 'unavailable';
  const text = `${code} is your BiteBee code. It works once and expires in 5 minutes. Never share it.`;
  const sent = cleanMobile(contact)
    ? await post(
        `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
        `Basic ${Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64')}`,
        'application/x-www-form-urlencoded',
        new URLSearchParams({ To: `+91${contact}`, From: env.TWILIO_FROM!, Body: text }).toString(),
      ).catch(() => false)
    : await post('https://api.resend.com/emails', `Bearer ${env.RESEND_API_KEY}`, 'application/json', JSON.stringify({ from: env.OTP_EMAIL_FROM, to: [contact], subject: 'Your BiteBee code', text })).catch(() => false);
  return sent ? 'sent' : 'unavailable';
}
