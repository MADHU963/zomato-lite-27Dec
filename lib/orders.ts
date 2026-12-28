import { randomUUID } from 'node:crypto';
import { db } from './db.ts';
import type { PricedCart } from './pricing.ts';
import { ORDER_STEPS, type Address, type Order, type OrderStatus, type PaymentMethod, type User } from './types.ts';

const iso = (column: string) => `to_char(${column} at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;
const ORDERS = `
  select o.number, o.status, json_build_object('id', r.id, 'name', r.name, 'logoUrl', r.logo_url) as restaurant,
         (select json_agg(json_build_object('dishId', i.dish_id, 'name', i.name, 'imageUrl', d.image_url, 'isVeg', i.is_veg, 'quantity', i.quantity,
                                            'unitPrice', i.unit_price, 'options', i.options, 'optionLabels', i.option_labels) order by i.id)
          from order_items i join dishes d on d.id = i.dish_id where i.order_id = o.id) as items,
         o.subtotal, o.delivery_fee as "deliveryFee", o.platform_fee as "platformFee", o.taxes, o.discount, o.total, o.coupon_code as "couponCode",
         o.payment_method as "paymentMethod", o.payment_status as "paymentStatus", o.customer_name as "customerName", o.mobile,
         o.address_label as "addressLabel", o.address_line as "addressLine", o.address_area as "addressArea", o.address_city as "addressCity", o.address_pincode as "addressPincode", o.distance_km as "distanceKm",
         o.instructions, o.contactless, o.eta_minutes as "etaMinutes",
         ${iso('o.created_at')} as "createdAt", ${iso('o.placed_at')} as "placedAt", ${iso('o.delivered_at')} as "deliveredAt",
         coalesce((select json_agg(json_build_object('status', e.status, 'at', ${iso('e.created_at')}) order by e.created_at)
                   from order_events e where e.order_id = o.id), '[]') as events,
         exists (select 1 from reviews v where v.order_id = o.id) as reviewed
  from orders o join restaurants r on r.id = o.restaurant_id
  where o.user_id = $1`;

export async function listOrders(userId: number) {
  return (await db().query(`${ORDERS} order by o.created_at desc limit 100`, [userId])) as Order[];
}

/** Null unless the order exists and belongs to this customer. */
export async function getOrder(userId: number, number: string) {
  return ((await db().query(`${ORDERS} and o.number = $2`, [userId, number]))[0] as Order) ?? null;
}

const isUniqueViolation = (error: unknown, name: string) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === '23505' && 'constraint' in error && error.constraint === name;

export async function createOrder(input: {
  user: User;
  clientKey: string;
  cart: PricedCart;
  address: Address;
  customerName: string;
  mobile: string;
  method: PaymentMethod;
  instructions: string | null;
  contactless: boolean;
}): Promise<{ number: string } | { error: string }> {
  const sql = db();
  const existing = async () =>
    (await sql.query('select number from orders where client_key = $1 and user_id = $2', [input.clientKey, input.user.id]))[0] as { number: string } | undefined;
  const done = await existing();
  if (done) return { number: done.number };

  const { cart, address } = input;
  const cod = input.method === 'cod';
  try {
    const [, , rows] = await sql.transaction([
      // One checkout at a time per customer, so two at once can't both take the last use of a coupon.
      sql.query(`select pg_advisory_xact_lock(hashtext('checkout'), $1)`, [input.user.id]),
      // Checkouts the customer walked away from before paying.
      sql.query(`update orders set status = 'cancelled', payment_status = 'cancelled' where user_id = $1 and status = 'payment_pending'`, [input.user.id]),
      sql.query(
        `with new as (select nextval(pg_get_serial_sequence('orders', 'id'))::int as id),
         saved as (
           insert into orders (id, number, client_key, user_id, restaurant_id, status, payment_method, payment_status, subtotal, delivery_fee, platform_fee, taxes,
                               discount, total, coupon_code, first_order_offer, customer_name, mobile, address_label, address_line, address_area, distance_km,
                               instructions, contactless, eta_minutes, placed_at, address_city, address_pincode)
           select id, 'BB-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || lpad(id::text, 6, '0'), $1::uuid, $2, $3, $4, $5, 'pending', $6, $7, $8, $9,
                  $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, case when $4 = 'placed' then now() end, $25, $26
           from new
           where $27::int is null or (select count(*) from orders where user_id = $2 and coupon_code = $12 and status <> 'cancelled') < $27
           returning id, number
         ), items as (
           insert into order_items (order_id, dish_id, name, is_veg, quantity, unit_price, options, option_labels)
           select saved.id, i.dish_id, i.name, i.is_veg, i.quantity, i.unit_price, i.options, array(select jsonb_array_elements_text(i.labels))
           from saved, jsonb_to_recordset($23::jsonb) as i(dish_id int, name text, is_veg boolean, quantity int, unit_price int, options jsonb, labels jsonb)
         ), event as (
           insert into order_events (order_id, status) select id, 'placed' from saved where $4 = 'placed'
         ), payment as (
           insert into payments (id, order_id, method, amount, status) select $24::uuid, id, 'cod', $11, 'due_on_delivery' from saved where $4 = 'placed'
         )
         select number from saved`,
        [
          input.clientKey, input.user.id, cart.restaurant.id, cod ? 'placed' : 'payment_pending', input.method, cart.subtotal, cart.deliveryFee, cart.platformFee, cart.taxes,
          cart.discount, cart.total, cart.coupon?.applied ? cart.coupon.code : null, cart.firstOrderOffer, input.customerName, input.mobile, address.label,
          [address.line, address.building, address.landmark && `near ${address.landmark}`].filter(Boolean).join(', '), address.place.locality, cart.distanceKm, input.instructions, input.contactless, cart.etaMinutes,
          JSON.stringify(cart.priced.map((l) => ({ dish_id: l.dishId, name: l.name, is_veg: l.isVeg, quantity: l.quantity, unit_price: l.basePrice + l.optionsPrice, options: l.options, labels: l.optionLabels }))),
          randomUUID(), address.place.city, address.place.pincode, cart.couponLimit,
        ],
      ),
    ]);
    if (!rows!.length) return { error: 'You’ve already used that coupon as many times as it allows.' };
    return { number: rows![0]!.number };
  } catch (error) {
    if (isUniqueViolation(error, 'orders_first_offer')) return { error: 'You have already used a first-order offer.' };
    const raced = isUniqueViolation(error, 'orders_client_key_key') && (await existing());
    if (raced) return { number: raced.number };
    throw error;
  }
}

export type PaymentOutcome = 'success' | 'failure' | 'cancel';

/**
 * The demo payment provider. The order is marked paid here, on the server, and only from a succeeded payment record.
 * A real gateway would replace the `outcome` argument with a verified webhook or signature.
 */
export async function settlePayment(userId: number, number: string, method: PaymentMethod, outcome: PaymentOutcome) {
  const success = outcome === 'success';
  const cod = method === 'cod';
  const rows = await db().query(
    `with o as (
       update orders set payment_method = $3, payment_status = $4, status = case when $5 then 'placed' else status end, placed_at = case when $5 then now() end
       where user_id = $1 and number = $2 and status = 'payment_pending' returning id, total
     ), p as (
       insert into payments (id, order_id, method, amount, status) select $6::uuid, id, $3, total, $7 from o
     ), e as (
       insert into order_events (order_id, status) select id, 'placed' from o where $5
     )
     select id from o`,
    [
      userId, number, method, cod ? 'pending' : success ? 'paid' : outcome === 'failure' ? 'failed' : 'cancelled', success || cod, randomUUID(),
      cod ? 'due_on_delivery' : success ? 'succeeded' : outcome === 'failure' ? 'failed' : 'cancelled',
    ],
  );
  return rows.length > 0;
}

/** Moves the simulated delivery on by one step, only from the step the customer is looking at. */
export async function advanceOrder(userId: number, number: string, from: string): Promise<boolean> {
  const next = ORDER_STEPS[ORDER_STEPS.indexOf(from as never) + 1];
  if (!ORDER_STEPS.includes(from as never) || !next) return false;
  const rows = await db().query(
    `with o as (
       update orders set status = $4, delivered_at = case when $4 = 'delivered' then now() end,
                         payment_status = case when $4 = 'delivered' and payment_method = 'cod' then 'paid' else payment_status end
       where user_id = $1 and number = $2 and status = $3 returning id, payment_method, total
     ), e as (
       insert into order_events (order_id, status) select id, $4 from o
     ), p as (
       insert into payments (id, order_id, method, amount, status) select $5::uuid, id, 'cod', total, 'collected' from o where $4 = 'delivered' and payment_method = 'cod'
     )
     select id from o`,
    [userId, number, from, next, randomUUID()],
  );
  return rows.length > 0;
}

/** Until the kitchen starts cooking. */
export const canCancel = (status: OrderStatus) => ['payment_pending', 'placed', 'accepted'].includes(status);

export async function cancelOrder(userId: number, number: string): Promise<boolean> {
  const rows = await db().query(
    `with o as (
       update orders set status = 'cancelled', payment_status = case when payment_status = 'paid' then 'refunded' else 'cancelled' end
       where user_id = $1 and number = $2 and status in ('payment_pending', 'placed', 'accepted') returning id, payment_status, payment_method, total
     ), e as (
       insert into order_events (order_id, status) select id, 'cancelled' from o
     ), p as (
       insert into payments (id, order_id, method, amount, status)
       select $3::uuid, id, payment_method, total, case when payment_status = 'refunded' then 'refunded' else 'cancelled' end from o
     )
     select id from o`,
    [userId, number, randomUUID()],
  );
  return rows.length > 0;
}
