import { checkRegistration, cleanMobile } from '@/lib/account';
import { issueOtp, takenFields } from '@/lib/auth';
import { fail, guardJson, overLimit, overLimitFor, tooMany } from '@/lib/http';

/** Creates a one-time code. For registration, every field is checked first so the code is the last step. */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const { purpose } = b;
    if (purpose !== 'register' && purpose !== 'login' && purpose !== 'reset') return fail(400, 'Say what the OTP is for.');
    let mobile = cleanMobile(b.mobile);
    if (purpose === 'register') {
      const checked = checkRegistration(b);
      if ('errors' in checked) return fail(400, 'Check the highlighted details.', { fields: checked.errors });
      const taken = await takenFields(checked.value.email, checked.value.mobile);
      if (taken) return fail(409, 'You may already have an account.', { fields: taken });
      mobile = checked.value.mobile;
    }
    if (!mobile) return fail(400, 'Enter a 10-digit Indian mobile number.', { fields: { mobile: 'Enter a 10-digit Indian mobile number.' } });
    if ((await overLimit(request, 'otp', 15)) || (await overLimitFor(`otp-mobile:${mobile}`, 6))) return tooMany();
    const result = await issueOtp(mobile, purpose);
    if ('wait' in result) return fail(429, `Wait ${result.wait} seconds before asking for another OTP.`, { wait: result.wait });
    return Response.json({ sent: true, demo: true, testOtp: result.testOtp });
  });
