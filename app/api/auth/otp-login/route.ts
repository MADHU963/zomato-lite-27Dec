import { cleanMobile } from '@/lib/account';
import { startSession, useOtp } from '@/lib/auth';
import { db } from '@/lib/db';
import { fail, guardJson, overLimit, tooMany } from '@/lib/http';

export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const mobile = cleanMobile(b.mobile);
    if (!mobile) return fail(400, 'Enter a 10-digit Indian mobile number.');
    if (await overLimit(request, 'otp-check', 30)) return tooMany();
    const wrong = await useOtp(mobile, 'login', b.otp);
    if (wrong) return fail(400, wrong);
    const [user] = await db().query('select id from users where mobile = $1', [mobile]);
    if (!user) return fail(400, 'That OTP isn’t right. Check it and try again.');
    await startSession(user.id);
    return Response.json({ success: true });
  });
