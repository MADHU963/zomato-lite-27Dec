import { cleanEmail, cleanMobile } from '@/lib/account';
import { checkPassword, findUser, markVerified, startSession, useOtp } from '@/lib/auth';
import { fail, guardJson, overLimit, overLimitFor, tooMany } from '@/lib/http';
import { sendOtp } from '@/lib/send-otp';

const wrongField = (field: string, message: string, status = 400) => fail(status, message, { fields: { [field]: message } });

/**
 * Signs a returning customer in at checkout: by mobile number and OTP, or by email, password and OTP.
 * Call it without `otp` to get a code, then again with it. Someone new gets `isNew`, and signs up through /api/auth/register.
 */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const byEmail = b.method === 'email';
    const contact = byEmail ? cleanEmail(b.email) : cleanMobile(b.mobile);
    if (!contact) return byEmail ? wrongField('email', 'Enter an email address like name@example.com.') : wrongField('mobile', 'Enter a 10-digit Indian mobile number.');
    if ((await overLimit(request, 'checkout', 40)) || (await overLimitFor(`login:${contact}`, 20))) return tooMany();
    const known = await findUser(contact);
    if (!known) return Response.json({ isNew: true });
    if (byEmail) {
      if (!b.password) return Response.json({ needsPassword: true });
      const right = typeof b.password === 'string' && b.password.length <= 200 && (await checkPassword({ email: contact, mobile: null }, b.password)) === known;
      if (!right) return wrongField('password', 'That isn’t the password for this account.', 401);
    }
    // Safe to show the test code to someone who has just proved they know the password.
    if (b.otp === undefined) return sendOtp(request, contact, 'login', byEmail);
    const wrong = await useOtp(contact, 'login', b.otp);
    if (wrong) return wrongField('otp', wrong);
    await markVerified(known, contact);
    await startSession(known);
    return Response.json({ success: true });
  });
