import { guardUser } from '@/lib/api';
import { db } from '@/lib/db';
import { fail } from '@/lib/http';
import { PAYMENT_METHODS } from '@/lib/types';
import { cleanName, nameError } from '@/lib/validation';

/** Changes the name or preferred payment. The email and mobile number change through /api/auth/verify, once checked with an OTP. */
export const PATCH = (request: Request) =>
  guardUser(request, async (user, b) => {
    const name = b.name === undefined ? user.name : String(b.name);
    const badName = nameError(name);
    const payment = b.preferredPayment === undefined ? user.preferredPayment : b.preferredPayment;
    if (badName) return fail(400, badName, { fields: { name: badName } });
    if (payment !== null && !Object.hasOwn(PAYMENT_METHODS, String(payment))) return fail(400, 'Choose one of the listed payment methods.');
    await db().query('update users set name = $2, preferred_payment = $3 where id = $1', [user.id, cleanName(name), payment]);
    return Response.json({ success: true });
  });
