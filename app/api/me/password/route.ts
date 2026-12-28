import { passwordError } from '@/lib/account';
import { guardUser } from '@/lib/api';
import { checkPassword, hashPassword, sessionTokenHash } from '@/lib/auth';
import { db } from '@/lib/db';
import { fail, overLimitFor, tooMany } from '@/lib/http';

/** Changes the password, or sets a first one for a customer who joined with only an OTP, and signs out every other device. */
export const POST = (request: Request) =>
  guardUser(request, async (user, b) => {
    const weak = passwordError(b.password);
    if (weak) return fail(400, weak, { fields: { password: weak } });
    if (b.confirm !== b.password) return fail(400, 'The two passwords don’t match.', { fields: { confirm: 'The two passwords don’t match.' } });
    if (await overLimitFor(`password:${user.id}`, 10)) return tooMany();
    if (user.hasPassword && !(await checkPassword({ email: user.email?.toLowerCase() ?? null, mobile: user.mobile }, String(b.current ?? '')))) {
      return fail(400, 'Your current password isn’t right.', { fields: { current: 'Your current password isn’t right.' } });
    }
    await db().query('update users set password_hash = $2 where id = $1', [user.id, await hashPassword(b.password as string)]);
    await db().query('delete from sessions where user_id = $1 and token_hash <> $2', [user.id, await sessionTokenHash()]);
    return Response.json({ success: true });
  });
