import { checkRegistration } from '@/lib/account';
import { createUser, startSession, takenFields } from '@/lib/auth';
import { fail, guardJson, overLimit, tooMany } from '@/lib/http';

/** Creates an account once both the email address and the mobile number have been verified. */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const checked = checkRegistration(b);
    if ('errors' in checked) return fail(400, 'Check the highlighted details.', { fields: checked.errors });
    if (await overLimit(request, 'register', 20)) return tooMany();
    const { email, mobile } = checked.value;
    const taken = await takenFields(email, mobile);
    if (taken) return fail(409, 'You may already have an account.', { fields: taken });
    const created = await createUser({ ...checked.value, emailProof: b.emailProof, mobileProof: b.mobileProof });
    if ('unverified' in created) {
      const say = { email: 'Verify your email address first.', mobile: 'Verify your mobile number first.' };
      return fail(400, created.unverified.map((key) => say[key]).join(' '), { fields: Object.fromEntries(created.unverified.map((key) => [key, say[key]])), unverified: created.unverified });
    }
    if ('taken' in created) return fail(409, 'An account with those details was just created. Log in instead.');
    await startSession(created.id);
    return Response.json({ success: true }, { status: 201 });
  });
