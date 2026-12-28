import { cleanEmail, cleanMobile, passwordError } from '@/lib/account';
import { checkPassword, createUser, findUser, issueOtp, startSession, useOtp } from '@/lib/auth';
import { fail, guardJson, overLimit, overLimitFor, tooMany } from '@/lib/http';
import { cleanName, nameError } from '@/lib/validation';

const wrongField = (field: string, message: string, status = 400) => fail(status, message, { fields: { [field]: message } });

/**
 * Signs a customer in at checkout, or creates their account: by mobile number and OTP, or by email, password and OTP.
 * Call it without `otp` to get a code, then again with it. Everything is checked both times.
 */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const byEmail = b.method === 'email';
    const email = byEmail ? cleanEmail(b.email) : null;
    const mobile = byEmail ? null : cleanMobile(b.mobile);
    const contact = email ?? mobile;
    if (!contact) return byEmail ? wrongField('email', 'Enter an email address like name@example.com.') : wrongField('mobile', 'Enter a 10-digit Indian mobile number.');
    const password = byEmail ? b.password : null;
    if (byEmail && (typeof password !== 'string' || !password || password.length > 200)) return wrongField('password', 'Enter a password.');
    if ((await overLimit(request, 'checkout', 40)) || (await overLimitFor(`login:${contact}`, 20))) return tooMany();

    const known = await findUser(contact);
    if (byEmail && known && (await checkPassword({ email, mobile: null }, password as string)) !== known) {
      return wrongField('password', 'This email already has an account, and that isn’t its password.', 401);
    }
    const weak = byEmail && !known && passwordError(password);
    if (weak) return wrongField('password', weak);

    const purpose = known ? 'login' : 'register';
    if (b.otp === undefined) {
      if ((await overLimit(request, 'otp', 15)) || (await overLimitFor(`otp-to:${contact}`, 6))) return tooMany();
      // Safe to show the test code to someone new, or to someone who has just proved they know the password.
      const result = await issueOtp(contact, purpose, !known || byEmail);
      if ('wait' in result) return fail(429, `Wait ${result.wait} seconds before asking for another OTP.`, { wait: result.wait });
      return Response.json({ sent: true, demo: true, testOtp: result.testOtp, isNew: !known });
    }

    const badName = !known && nameError(typeof b.name === 'string' ? b.name : '');
    if (badName) return wrongField('name', badName);
    const wrong = await useOtp(contact, purpose, b.otp);
    if (wrong) return wrongField('otp', wrong);
    const id = known ?? (await createUser({ name: cleanName(b.name as string), email, mobile, password: password as string | null }));
    if (!id) return fail(409, 'An account with those details was just created. Please start again.');
    await startSession(id);
    return Response.json({ success: true }, { status: known ? 200 : 201 });
  });
