import { cleanContact, cleanEmail } from '@/lib/account';
import { getUser, proveContact, takenFields, useOtp } from '@/lib/auth';
import { db } from '@/lib/db';
import { fail, guardJson, overLimit, tooMany } from '@/lib/http';

/**
 * Checks a code for one email address or mobile number. When signing up it answers with a proof to send with the
 * registration; for someone signed in it saves the contact to their account as verified.
 */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const contact = cleanContact(b.contact);
    if (!contact || (b.purpose !== 'register' && b.purpose !== 'contact')) return fail(400, 'Enter the email address or mobile number you are verifying.');
    if (await overLimit(request, 'otp-check', 60)) return tooMany();
    const user = b.purpose === 'contact' ? await getUser() : null;
    if (b.purpose === 'contact' && !user) return fail(401, 'Log in to continue.');
    const wrong = await useOtp(contact, b.purpose, b.otp);
    if (wrong) return fail(400, wrong, { fields: { otp: wrong } });
    if (!user) return Response.json({ verified: true, proof: await proveContact(contact) });

    const email = cleanEmail(contact);
    const taken = await takenFields(email, email ? null : contact, user.id);
    if (taken) return fail(409, Object.values(taken)[0]!);
    await db().query(email ? 'update users set email = $2, email_verified_at = now() where id = $1' : 'update users set mobile = $2, mobile_verified_at = now() where id = $1', [user.id, contact]);
    return Response.json({ verified: true });
  });
