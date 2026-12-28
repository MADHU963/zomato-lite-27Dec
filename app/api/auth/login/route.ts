import { cleanEmail, cleanMobile } from '@/lib/account';
import { checkPassword, startSession } from '@/lib/auth';
import { fail, guardJson, overLimit, overLimitFor, tooMany } from '@/lib/http';

export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const email = cleanEmail(b.login);
    const mobile = cleanMobile(b.login);
    if (!email && !mobile) return fail(400, 'Enter your email address or 10-digit mobile number.');
    if (typeof b.password !== 'string' || !b.password || b.password.length > 200) return fail(400, 'Enter your password.');
    if ((await overLimit(request, 'login', 30)) || (await overLimitFor(`login:${email ?? mobile}`, 10))) return tooMany();
    const id = await checkPassword({ email, mobile }, b.password);
    if (!id) return fail(401, 'Those details don’t match an account.');
    await startSession(id);
    return Response.json({ success: true });
  });
