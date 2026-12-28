import { cleanContact, passwordError } from '@/lib/account';
import { hashPassword, markVerified, startSession, useOtp } from '@/lib/auth';
import { db } from '@/lib/db';
import { fail, guardJson, overLimit, tooMany } from '@/lib/http';

/** Sets a new password after an OTP and signs out every other session. */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const contact = cleanContact(b.contact);
    if (!contact) return fail(400, 'Enter your email address or 10-digit mobile number.');
    const weak = passwordError(b.password);
    if (weak) return fail(400, weak, { fields: { password: weak } });
    if (b.confirm !== b.password) return fail(400, 'The two passwords don’t match.', { fields: { confirm: 'The two passwords don’t match.' } });
    if (await overLimit(request, 'otp-check', 30)) return tooMany();
    const wrong = await useOtp(contact, 'reset', b.otp);
    if (wrong) return fail(400, wrong, { fields: { otp: wrong } });
    const [user] = await db().query('update users set password_hash = $2 where mobile = $1 or lower(email) = $1 returning id', [contact, await hashPassword(b.password as string)]);
    if (!user) return fail(400, 'That OTP isn’t right. Check it and try again.');
    await db().query('delete from sessions where user_id = $1', [user.id]);
    await markVerified(user.id, contact);
    await startSession(user.id);
    return Response.json({ success: true });
  });
