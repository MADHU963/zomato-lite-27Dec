import { db } from './db.ts';
import { isWeekend, rupees } from './time.ts';
import type { Coupon } from './types.ts';

const COUPONS = `
  select c.code, c.title, c.kind, c.value, c.min_order as "minOrder", c.max_discount as "maxDiscount", c.restaurant_id as "restaurantId",
         r.name as "restaurantName", c.city_id as "cityId", t.name as "cityName", c.per_customer_limit as "customerLimit", c.first_order_only as "firstOrderOnly", c.weekend_only as "weekendOnly", c.terms,
         to_char(c.expires_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "expiresAt",
         case when not c.active then 'This coupon is no longer running.'
              when c.expires_at <= now() then 'This coupon has expired.'
              when c.starts_at > now() then 'This coupon hasn’t started yet.' end as unavailable
  from restaurant_coupons c left join restaurants r on r.id = c.restaurant_id left join cities t on t.id = c.city_id`;

const decorate = (c: Coupon): Coupon =>
  !c.unavailable && c.weekendOnly && !isWeekend() ? { ...c, unavailable: 'Only valid on Saturday and Sunday.' } : c;

/** Everything running in one city: its own coupons, its restaurants' and the ones that work everywhere. */
export async function listCoupons(cityId: number): Promise<Coupon[]> {
  const rows = (await db().query(`${COUPONS} where c.active and (c.city_id is null or c.city_id = $1) order by c.restaurant_id nulls first, c.city_id nulls last, c.first_order_only desc, c.min_order`, [cityId])) as Coupon[];
  return rows.map(decorate);
}

export async function findCoupon(code: string): Promise<Coupon | null> {
  const rows = (await db().query(`${COUPONS} where c.code = $1`, [code])) as Coupon[];
  return rows[0] ? decorate(rows[0]) : null;
}

interface Basket {
  restaurantId: number;
  /** The restaurant's city. */
  cityId: number;
  subtotal: number;
  deliveryFee: number;
  /** Null when nobody is signed in. */
  hasOrderedBefore: boolean | null;
  /** Times this customer has already used this coupon. */
  timesUsed: number;
}

/** The one place that decides whether a coupon applies and what it is worth. */
export function applyCoupon(c: Coupon, b: Basket): { discount: number; reason: null } | { discount: 0; reason: string } {
  const no = (reason: string) => ({ discount: 0 as const, reason });
  if (c.unavailable) return no(c.unavailable);
  if (c.cityId && c.cityId !== b.cityId) return no(`Only valid for deliveries in ${c.cityName}.`);
  if (c.restaurantId && c.restaurantId !== b.restaurantId) return no(`Only valid at ${c.restaurantName}.`);
  if (c.firstOrderOnly && b.hasOrderedBefore === null) return no('Log in to use this first-order offer.');
  if (c.firstOrderOnly && b.hasOrderedBefore) return no('Only valid on your first BiteBee order.');
  if (c.customerLimit !== null && b.timesUsed >= c.customerLimit) return no(`You’ve used this coupon ${c.customerLimit} ${c.customerLimit === 1 ? 'time' : 'times'}, the most it allows.`);
  if (b.subtotal < c.minOrder) return no(`Minimum order value of ${rupees(c.minOrder)} required.`);
  if (c.kind === 'free_delivery') {
    return b.deliveryFee ? { discount: b.deliveryFee, reason: null } : no('Delivery is already free here.');
  }
  const worth = c.kind === 'flat' ? c.value : Math.floor((b.subtotal * c.value) / 100);
  return { discount: Math.min(worth, c.maxDiscount ?? worth, b.subtotal), reason: null };
}
