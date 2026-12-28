// How OTPs travel. Nothing here is sent: Gmail's connection is replaced.
import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import nodemailer from 'nodemailer';
import { channelFor, deliver } from '../lib/otp-delivery.ts';

const NAMES = ['RESEND_API_KEY', 'OTP_EMAIL_FROM', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM', 'OTP_TEST_MODE'];
const setup = (values) => {
  for (const n of NAMES) delete process.env[n];
  Object.assign(process.env, values);
};
const gmail = { GMAIL_USER: 'bee@example.com', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' };
const fakeGmail = (sendMail) => mock.method(nodemailer, 'createTransport', () => ({ sendMail, close() {} }));
afterEach(() => mock.restoreAll());

test('Gmail sends the code and never falls back to showing it', async () => {
  setup({ ...gmail, OTP_TEST_MODE: '1' });
  const mail = [];
  const made = fakeGmail(async (m) => mail.push(m));
  assert.equal(channelFor('asha@example.com'), 'provider');
  assert.equal(await deliver('asha@example.com', '482913'), 'sent');
  assert.equal(mail[0].to.address, 'asha@example.com');
  assert.match(mail[0].text, /482913/);
  assert.equal(made.mock.calls[0].arguments[0].auth.pass, 'abcdefghijklmnop');
});

test('a refusal from Gmail is reported without the code or the address', async () => {
  setup({ ...gmail, OTP_TEST_MODE: '1' });
  const logged = mock.method(console, 'error', () => {});
  fakeGmail(async () => {
    throw Object.assign(new Error('asha@example.com 482913'), { code: 'EAUTH' });
  });
  assert.equal(await deliver('asha@example.com', '482913'), 'unavailable');
  const text = JSON.stringify(logged.mock.calls.map((c) => c.arguments));
  assert.match(text, /EAUTH/);
  assert.doesNotMatch(text, /asha|482913/);
});

test('each contact uses its own channel', () => {
  setup({ ...gmail, OTP_TEST_MODE: '1' });
  assert.equal(channelFor('9876543210'), 'test');
  setup({ GMAIL_USER: 'bee@example.com' });
  assert.equal(channelFor('asha@example.com'), 'none');
  // An ordinary password in place of an app password.
  setup({ ...gmail, GMAIL_APP_PASSWORD: 'Secret#12', OTP_TEST_MODE: '1' });
  assert.equal(channelFor('asha@example.com'), 'test');
  setup({ OTP_TEST_MODE: '1' });
  assert.equal(channelFor('asha@example.com'), 'test');
});
