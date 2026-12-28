import { cleanMobile } from '@/lib/account';
import { guardUser } from '@/lib/api';
import { cartFrom } from '@/lib/cart-input';
import { fail, overLimitFor, tooMany } from '@/lib/http';
import { createOrder } from '@/lib/orders';
import { PAYMENT_METHODS, type PaymentMethod } from '@/lib/types';
import { cleanComment, cleanName, isUuid, nameError } from '@/lib/validation';

/** Places the order. Online payments leave it waiting at `payment_pending` until the payment succeeds. */
export const POST = (request: Request) =>
  guardUser(request, async (user, b) => {
    if (!isUuid(b.clientKey)) return fail(400, 'clientKey must be a UUID.');
    const badName = nameError(typeof b.customerName === 'string' ? b.customerName : '');
    if (badName) return fail(400, badName, { fields: { customerName: badName } });
    const mobile = cleanMobile(b.mobile);
    if (!mobile) return fail(400, 'Enter a 10-digit Indian mobile number.', { fields: { mobile: 'Enter a 10-digit Indian mobile number.' } });
    if (typeof b.method !== 'string' || !Object.hasOwn(PAYMENT_METHODS, b.method)) return fail(400, 'Choose how you want to pay.');
    const instructions = typeof b.instructions === 'string' ? cleanComment(b.instructions) : '';
    if (instructions.length > 200) return fail(400, 'Keep delivery instructions to 200 characters or fewer.');
    if (await overLimitFor(`order:${user.id}`, 30)) return tooMany();

    const result = await cartFrom(b, user);
    if (!result) return fail(400, 'That cart can’t be ordered. Try emptying it and starting again.');
    const { cart, address } = result;
    if (!address) return fail(400, 'Choose a delivery address.');
    if (cart.dropped.length) return fail(409, 'Something in your cart is no longer on the menu. Check your cart and try again.');
    if (cart.problem) return fail(409, cart.problem);
    if (cart.coupon && !cart.coupon.applied) return fail(409, `${cart.coupon.code}: ${cart.coupon.message}`);
    // The customer agreed to a price; never charge a different one.
    if (b.expectedTotal !== cart.total) return fail(409, 'Prices have changed since you opened this page. Check the new total and try again.');

    const created = await createOrder({
      user, cart, address, clientKey: b.clientKey, customerName: cleanName(b.customerName as string), mobile, method: b.method as PaymentMethod,
      instructions: instructions || null, contactless: b.contactless === true,
    });
    if ('error' in created) return fail(409, created.error);
    return Response.json({ number: created.number, next: b.method === 'cod' ? 'confirmed' : 'pay' }, { status: 201 });
  });
