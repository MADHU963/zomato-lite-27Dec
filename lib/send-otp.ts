import { maskContact } from './account.ts';
import { issueOtp, type OtpPurpose } from './auth.ts';
import { fail, overLimit, overLimitFor, tooMany } from './http.ts';

/** Issues a code within the request limits and says what happened. The code itself is only ever included in test mode. */
export async function sendOtp(request: Request, contact: string, purpose: OtpPurpose, show?: boolean) {
  if ((await overLimit(request, 'otp', 40)) || (await overLimitFor(`otp-to:${contact}`, 6))) return tooMany();
  const result = await issueOtp(contact, purpose, show);
  if ('wait' in result) return fail(429, `Wait ${result.wait} seconds before asking for another OTP.`, { wait: result.wait });
  if ('unavailable' in result) return fail(503, 'We can’t send OTPs right now. Please try again later.');
  return Response.json({ sent: true, to: maskContact(contact), test: result.test, ...(result.test && { testOtp: result.testOtp }) });
}
