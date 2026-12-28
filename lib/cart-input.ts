import { getAddress } from './addresses.ts';
import { getPlace } from './place.ts';
import { parseItems, priceCart } from './pricing.ts';
import type { User } from './types.ts';

/** Reads a cart from a request body and prices it for the chosen address, or for the browsing location. */
export async function cartFrom(b: Record<string, unknown>, user: User | null) {
  const items = parseItems(b.items);
  if (!items || !Number.isInteger(b.restaurantId)) return null;
  const address = user && Number.isInteger(b.addressId) ? await getAddress(user.id, b.addressId as number) : null;
  const couponCode = typeof b.couponCode === 'string' && b.couponCode.trim() ? b.couponCode.trim().toUpperCase().slice(0, 30) : null;
  const cart = await priceCart({ restaurantId: b.restaurantId as number, items, couponCode, place: address?.place ?? (await getPlace()), userId: user?.id ?? null });
  return cart && { cart, address };
}
