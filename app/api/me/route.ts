import { cleanEmail } from '@/lib/account';
import { guardUser } from '@/lib/api';
import { db } from '@/lib/db';
import { fail } from '@/lib/http';
import { PAYMENT_METHODS } from '@/lib/types';
import { cleanName, nameError } from '@/lib/validation';

/** Changes any of name, email and preferredPayment. The verified mobile number stays as it is. */
export const PATCH = (request: Request) =>
  guardUser(request, async (user, b) => {
    const name = b.name === undefined ? user.name : String(b.name);
    const badName = nameError(name);
    const email = b.email === undefined ? user.email : cleanEmail(b.email);
    const payment = b.preferredPayment === undefined ? user.preferredPayment : b.preferredPayment;
    if (badName) return fail(400, badName, { fields: { name: badName } });
    // Someone who joined with only a mobile number can leave the email empty.
    if (!email && !(user.email === null && !b.email)) return fail(400, 'Enter an email address like name@example.com.', { fields: { email: 'Enter an email address like name@example.com.' } });
    if (payment !== null && !Object.hasOwn(PAYMENT_METHODS, String(payment))) return fail(400, 'Choose one of the listed payment methods.');
    const [taken] = await db().query('select 1 from users where lower(email) = $1 and id <> $2', [email, user.id]);
    if (taken) return fail(409, 'Another account uses that email.', { fields: { email: 'Another account uses that email.' } });
    await db().query('update users set name = $2, email = $3, preferred_payment = $4 where id = $1', [user.id, cleanName(name), email, payment]);
    return Response.json({ success: true });
  });
