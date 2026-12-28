import { cleanContact } from '@/lib/account';
import { findUser, markVerified, startSession, useOtp } from '@/lib/auth';
import { fail, guardJson, overLimit, tooMany } from '@/lib/http';

export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const contact = cleanContact(b.contact);
    if (!contact) return fail(400, 'Enter your email address or 10-digit mobile number.');
    if (await overLimit(request, 'otp-check', 30)) return tooMany();
    const wrong = await useOtp(contact, 'login', b.otp);
    if (wrong) return fail(400, wrong);
    const user = await findUser(contact);
    if (!user) return fail(400, 'That OTP isn’t right. Check it and try again.');
    await markVerified(user, contact);
    await startSession(user);
    return Response.json({ success: true });
  });
