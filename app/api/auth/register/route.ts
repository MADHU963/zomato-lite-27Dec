import { checkRegistration } from '@/lib/account';
import { createUser, startSession, takenFields, useOtp } from '@/lib/auth';
import { fail, guardJson, overLimit, tooMany } from '@/lib/http';

export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const checked = checkRegistration(b);
    if ('errors' in checked) return fail(400, 'Check the highlighted details.', { fields: checked.errors });
    if (await overLimit(request, 'register', 20)) return tooMany();
    const { email, mobile } = checked.value;
    const taken = await takenFields(email, mobile);
    if (taken) return fail(409, 'You may already have an account.', { fields: taken });
    const wrong = await useOtp(mobile, 'register', b.otp);
    if (wrong) return fail(400, wrong, { fields: { otp: wrong } });
    const id = await createUser(checked.value);
    if (!id) return fail(409, 'An account with those details was just created. Log in instead.');
    await startSession(id);
    return Response.json({ success: true }, { status: 201 });
  });
