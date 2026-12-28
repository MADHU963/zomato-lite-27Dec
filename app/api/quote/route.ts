import { getUser } from '@/lib/auth';
import { cartFrom } from '@/lib/cart-input';
import { fail, guardJson } from '@/lib/http';

/** Prices a cart. Every amount the app shows comes from here. */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const result = await cartFrom(b, await getUser());
    if (!result) return fail(400, 'That cart can’t be priced. Try emptying it and starting again.');
    const { priced: _, firstOrderOffer: __, ...quote } = result.cart;
    return Response.json(quote);
  });
