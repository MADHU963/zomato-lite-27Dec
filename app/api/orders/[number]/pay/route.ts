import { guardUser } from '@/lib/api';
import { fail } from '@/lib/http';
import { settlePayment, type PaymentOutcome } from '@/lib/orders';
import { PAYMENT_METHODS, type PaymentMethod } from '@/lib/types';

/** The payment simulation. No card, UPI or bank details are accepted. */
export const POST = (request: Request, { params }: { params: Promise<{ number: string }> }) =>
  guardUser(request, async (user, { method, outcome }) => {
    if (typeof method !== 'string' || !Object.hasOwn(PAYMENT_METHODS, method)) return fail(400, 'Choose how you want to pay.');
    if (typeof outcome !== 'string' || !['success', 'failure', 'cancel'].includes(outcome)) return fail(400, 'outcome must be success, failure or cancel.');
    const settled = await settlePayment(user.id, (await params).number, method as PaymentMethod, outcome as PaymentOutcome);
    return settled ? Response.json({ outcome }) : fail(409, 'This order isn’t waiting for a payment.');
  });
