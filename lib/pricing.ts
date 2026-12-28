import { applyCoupon, findCoupon } from './coupons.ts';
import { SERVICE_AREAS, travelMinutes } from './catalog.ts';
import { db } from './db.ts';
import { distanceKm, placeName, serves, type ServiceArea } from './places.ts';
import { hoursLabel, isOpenNow, rupees } from './time.ts';
import type { CartItem, OptionGroup, Place, Quote, QuoteLine } from './types.ts';

export const PLATFORM_FEE = 5;
export const TAX_PERCENT = 5;
const MAX_LINES = 40;
const MAX_QUANTITY = 20;

export function parseItems(value: unknown): CartItem[] | null {
  if (!Array.isArray(value) || !value.length || value.length > MAX_LINES) return null;
  const items: CartItem[] = [];
  for (const raw of value) {
    const i = (raw ?? {}) as Record<string, unknown>;
    const options = (i.options ?? {}) as Record<string, unknown>;
    if (!Number.isInteger(i.dishId) || !Number.isInteger(i.quantity) || (i.quantity as number) < 1 || (i.quantity as number) > MAX_QUANTITY) return null;
    if (typeof options !== 'object' || Array.isArray(options)) return null;
    if (!Object.values(options).every((v) => Array.isArray(v) && v.length <= 20 && v.every((c) => typeof c === 'string'))) return null;
    items.push({ key: String(i.key ?? '').slice(0, 300), dishId: i.dishId as number, quantity: i.quantity as number, options: options as Record<string, string[]> });
  }
  return items;
}

/** Checks the choices against the menu. Null if any of them is not on offer. */
function priceOptions(groups: OptionGroup[], chosen: Record<string, string[]>) {
  let price = 0;
  const labels: string[] = [];
  const options: Record<string, string[]> = {};
  if (Object.keys(chosen).some((id) => !groups.some((g) => g.id === id))) return null;
  for (const group of groups) {
    const ids = [...new Set(chosen[group.id] ?? [])];
    if (group.type === 'single' && ids.length > 1) return null;
    // Leaving out a single choice means the first, standard one.
    if (group.type === 'single' && !ids.length && group.choices[0]) ids.push(group.choices[0].id);
    for (const id of ids) {
      const choice = group.choices.find((c) => c.id === id);
      if (!choice) return null;
      price += choice.price;
      labels.push(choice.name);
    }
    if (ids.length) options[group.id] = ids;
  }
  return { price, labels, options };
}

export interface PricedCart extends Quote {
  priced: (QuoteLine & { options: Record<string, string[]> })[];
  firstOrderOffer: boolean;
  couponLimit: number | null;
}

/** Prices a cart from the menu in the database. The browser's own numbers are never used. */
export async function priceCart(input: {
  restaurantId: number;
  items: CartItem[];
  couponCode: string | null;
  place: Place | null;
  userId: number | null;
}): Promise<PricedCart | null> {
  const [[restaurants, dishes, previous], coupon] = await Promise.all([
    db().transaction((sql) => [
      sql.query(
        `select id, name, logo_url as "logoUrl", lat, lng, delivery_fee, min_order, prep_minutes, city_id as "cityId", operating_status as status, ${SERVICE_AREAS},
                to_char(opens_at, 'HH24:MI') as opens, to_char(closes_at, 'HH24:MI') as closes
         from restaurants r where id = $1 and lat is not null and lng is not null`,
        [input.restaurantId],
      ),
      sql.query(
        `select id, name, image_url as "imageUrl", is_veg as "isVeg", price, options from dishes
         where restaurant_id = $1 and active and price is not null and id = any($2::int[])`,
        [input.restaurantId, input.items.map((i) => i.dishId)],
      ),
      sql.query(
        `select count(*)::int as orders, (count(*) filter (where coupon_code = $2))::int as uses from orders where user_id = $1 and status not in ('cancelled', 'payment_pending')`,
        [input.userId, input.couponCode],
      ),
    ]),
    input.couponCode ? findCoupon(input.couponCode) : null,
  ]);
  const r = restaurants?.[0];
  if (!r) return null;

  const priced: PricedCart['priced'] = [];
  const dropped: string[] = [];
  for (const item of input.items) {
    const dish = dishes?.find((d) => d.id === item.dishId);
    const extra = dish && priceOptions(dish.options, item.options);
    if (!dish || !extra) {
      dropped.push(item.key);
      continue;
    }
    priced.push({
      key: item.key, dishId: dish.id, name: dish.name, imageUrl: dish.imageUrl, isVeg: dish.isVeg, quantity: item.quantity,
      basePrice: dish.price, optionsPrice: extra.price, optionLabels: extra.labels, options: extra.options, lineTotal: (dish.price + extra.price) * item.quantity,
    });
  }

  const subtotal = priced.reduce((sum, l) => sum + l.lineTotal, 0);
  const deliveryFee = r.delivery_fee as number;
  const { place } = input;
  const here = place && serves(r as { lat: number; lng: number; cityId: number; areas: ServiceArea[] }, place) ? distanceKm(place, r as { lat: number; lng: number }) : null;
  let discount = 0;
  let couponResult: Quote['coupon'] = null;
  if (input.couponCode) {
    const result = coupon
      ? applyCoupon(coupon, {
          restaurantId: input.restaurantId, cityId: r.cityId, subtotal, deliveryFee,
          hasOrderedBefore: input.userId ? previous![0]!.orders > 0 : null, timesUsed: previous![0]!.uses,
        })
      : { discount: 0, reason: 'We don’t recognise that code.' };
    discount = result.discount;
    couponResult = { code: input.couponCode, applied: !result.reason, message: result.reason ?? `You save ${rupees(discount)}.` };
  }
  // Tax is on the food after any food discount; a free-delivery offer does not change the food's price.
  const taxable = subtotal - (coupon?.kind === 'free_delivery' ? 0 : discount);
  const taxes = Math.round((taxable * TAX_PERCENT) / 100);

  let problem: string | null = null;
  if (!priced.length) problem = 'Your cart is empty.';
  else if (!place) problem = 'Choose where you would like this delivered.';
  else if (here === null) problem = `We’re sorry! ${r.name} does not currently deliver to ${placeName(place)}.`;
  else if (r.status !== 'active') problem = `${r.name} isn’t taking orders at the moment.`;
  else if (!isOpenNow(r.opens, r.closes)) problem = `${r.name} is closed right now. Hours: ${hoursLabel(r.opens, r.closes)}.`;
  else if (subtotal < r.min_order) problem = `Add ${rupees(r.min_order - subtotal)} more to reach this restaurant’s ${rupees(r.min_order)} minimum.`;

  return {
    restaurant: { id: r.id, name: r.name, logoUrl: r.logoUrl },
    priced,
    lines: priced.map(({ options: _, ...line }) => line),
    dropped, subtotal, deliveryFee, platformFee: PLATFORM_FEE, taxes, discount,
    total: subtotal + deliveryFee + PLATFORM_FEE + taxes - discount,
    coupon: couponResult,
    distanceKm: here,
    etaMinutes: here === null ? null : r.prep_minutes + travelMinutes(here) + 5,
    problem,
    wrongPlace: priced.length > 0 && here === null,
    firstOrderOffer: Boolean(couponResult?.applied && coupon?.firstOrderOnly),
    couponLimit: couponResult?.applied ? (coupon?.customerLimit ?? null) : null,
  };
}
