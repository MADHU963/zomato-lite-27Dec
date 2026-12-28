import { cleanContact, cleanEmail } from '@/lib/account';
import { getUser, takenFields } from '@/lib/auth';
import { fail, guardJson } from '@/lib/http';
import { sendOtp } from '@/lib/send-otp';

/**
 * Creates a one-time code. `register` and `contact` verify one email address or mobile number at a time;
 * `login` and `reset` are for an existing account.
 */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const { purpose } = b;
    if (purpose !== 'register' && purpose !== 'login' && purpose !== 'reset' && purpose !== 'contact') return fail(400, 'Say what the OTP is for.');
    const contact = cleanContact(b.contact);
    if (!contact) return fail(400, 'Enter an email address like name@example.com or a 10-digit Indian mobile number.');
    if (purpose === 'register' || purpose === 'contact') {
      const user = purpose === 'contact' ? await getUser() : null;
      if (purpose === 'contact' && !user) return fail(401, 'Log in to continue.');
      const email = cleanEmail(contact);
      const taken = await takenFields(email, email ? null : contact, user?.id);
      if (taken) return fail(409, Object.values(taken)[0]!, { fields: taken });
    }
    return sendOtp(request, contact, purpose);
  });
