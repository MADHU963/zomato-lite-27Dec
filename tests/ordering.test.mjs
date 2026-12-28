// Accounts, pricing, coupons, orders and verified reviews. Same setup as api.test.mjs:
// a temporary restaurant and temporary customers, all deleted at the end.
import assert from 'node:assert/strict';
import { randomInt, randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { neon } from '@neondatabase/serverless';
import { cleanMobile, passwordError, passwordStrength } from '../lib/account.ts';
import { safeNext } from '../lib/client.ts';
import { applyCoupon } from '../lib/coupons.ts';
import { matches } from '../lib/match.ts';
import { distanceKm, parsePlace } from '../lib/places.ts';
import { isOpenNow } from '../lib/time.ts';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const sql = neon(process.env.DATABASE_URL);
const caller = `test-${randomUUID()}`;
const PASSWORD = 'Honey#Bee42';
const OPTIONS = [
  { id: 'size', name: 'Size', type: 'single', choices: [{ id: 's', name: 'Small', price: 0 }, { id: 'l', name: 'Large', price: 50 }] },
  { id: 'extras', name: 'Extras', type: 'multi', choices: [{ id: 'cheese', name: 'Cheese', price: 20 }] },
];
const suffix = randomUUID().slice(0, 6).toUpperCase();
const mobiles = [];
const emails = [];
let restaurant, dish, second, asha, ravi;

/** A customer with their own cookies. */
function client() {
  const jar = new Map();
  const call = async (method, path, body, headers = {}) => {
    const response = await fetch(`${BASE}/api/${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-real-ip': caller, cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...headers },
      body: body && JSON.stringify(body),
    });
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(';');
      jar.set(pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1));
    }
    return { status: response.status, body: await response.json().catch(() => null), cookies: response.headers.getSetCookie() };
  };
  return { jar, post: (path, body, headers) => call('POST', path, body ?? {}, headers), call };
}
const person = () => {
  const mobile = `6${String(randomInt(1e9)).padStart(9, '0')}`;
  mobiles.push(mobile);
  return { name: 'Test Customer', email: `test-${mobile}@example.com`, mobile, password: PASSWORD, confirm: PASSWORD };
};
async function join() {
  const c = client();
  const details = person();
  const { body } = await c.post('auth/otp', { purpose: 'register', ...details });
  assert.equal((await c.post('auth/register', { ...details, otp: body.testOtp })).status, 201);
  const address = await c.post('addresses', { label: 'Home', line: '12 Test Lane', area: 'Model Town' });
  return Object.assign(c, { details, address: address.body.id });
}
const cart = (extra) => ({ restaurantId: restaurant, items: [{ key: 'a', dishId: dish, quantity: 2, options: { size: ['l'], extras: ['cheese'] } }], ...extra });
const order = (who, extra) => ({ ...cart(), clientKey: randomUUID(), addressId: who.address, customerName: 'Test Customer', mobile: who.details.mobile, method: 'upi', expectedTotal: 379, ...extra });
const status = async (number) => (await sql.query('select status, payment_status as payment from orders where number = $1', [number]))[0];

before(async () => {
  restaurant = (await sql.query("insert into restaurants (name, cuisine, area, lat, lng, delivery_fee, min_order) values ('Temporary ordering test', 'Test', 'Test', 30.8885, 75.8462, 17, 100) returning id"))[0].id;
  [dish, second] = (await sql.query("insert into dishes (restaurant_id, name, price, options) values ($1, 'Pizza', 100, $2), ($1, 'Tea', 40, '[]') returning id", [restaurant, JSON.stringify(OPTIONS)])).map((r) => r.id);
  await sql.query(
    `insert into restaurant_coupons (code, title, kind, value, min_order, restaurant_id, first_order_only, expires_at) values
     ($1, 'First', 'flat', 50, 0, $4, true, now() + interval '1 day'), ($2, 'Big', 'percent', 10, 500, $4, false, now() + interval '1 day'), ($3, 'Old', 'flat', 10, 0, $4, false, now() - interval '1 day')`,
    [`FIRST${suffix}`, `BIG${suffix}`, `OLD${suffix}`, restaurant],
  );
  [asha, ravi] = await Promise.all([join(), join()]);
});
after(async () => {
  await sql.query('delete from users where mobile = any($1::text[]) or lower(email) = any($2::text[])', [mobiles, emails]);
  await sql.query('delete from otp_codes where mobile = any($1::text[])', [[...mobiles, ...emails]]);
  if (restaurant) await sql.query('delete from restaurants where id = $1', [restaurant]);
});

// --- rules ---------------------------------------------------------------------

test('passwords need every kind of character and must fit bcrypt', () => {
  for (const weak of ['', 'Ab1!', 'alllower1!', 'ALLUPPER1!', 'NoNumber!!', 'NoSymbol11', `Aa1!${'x'.repeat(70)}`]) assert.ok(passwordError(weak), weak);
  assert.equal(passwordError(PASSWORD), null);
  assert.deepEqual([passwordStrength('abc'), passwordStrength('Abcdef1!'), passwordStrength(PASSWORD)], ['Weak', 'Medium', 'Strong']);
});
test('mobile numbers are normalised', () => {
  for (const ok of ['9876543210', '+91 98765 43210', '098765-43210', '919876543210']) assert.equal(cleanMobile(ok), '9876543210', ok);
  for (const no of ['12345', '5876543210', '98765432101', null]) assert.equal(cleanMobile(no), null);
});
test('opening hours can run past midnight', () => {
  const at = (ist) => new Date(`2026-12-28T${ist}:00+05:30`);
  assert.equal(isOpenNow('10:00', '01:00', at('00:30')), true);
  assert.equal(isOpenNow('10:00', '01:00', at('02:00')), false);
  assert.equal(isOpenNow('11:00', '23:00', at('23:00')), false);
  assert.equal(isOpenNow('00:00', '00:00', at('04:00')), true);
});
test('distance, location cookie, search and redirects', () => {
  assert.equal(distanceKm({ lat: 30.9, lng: 75.8 }, { lat: 30.9, lng: 75.8 }), 0);
  assert.ok(Math.abs(distanceKm({ lat: 28.6139, lng: 77.209 }, { lat: 19.076, lng: 72.8777 }) - 1148) < 10);
  assert.equal(parsePlace('{"lat":999,"lng":0,"label":"x","source":"demo"}').label, 'Sarabha Nagar');
  assert.ok(matches('burgers', 'Classic Burger') && matches('biry', 'Veg Biryani') && !matches('egg', 'Veg Biryani'));
  assert.deepEqual(['/orders', '//evil.example', '/\\evil.example', 'https://evil.example', null].map(safeNext), ['/orders', '/', '/', '/', '/']);
});
test('a coupon never takes off more than the food costs', () => {
  const coupon = { kind: 'flat', value: 100, minOrder: 0, maxDiscount: null, restaurantId: null, firstOrderOnly: false, unavailable: null };
  assert.equal(applyCoupon(coupon, { restaurantId: 1, subtotal: 60, deliveryFee: 20, hasOrderedBefore: false }).discount, 60);
});

// --- accounts ------------------------------------------------------------------

test('an account needs a strong password and the right OTP, which works once', async () => {
  const c = client();
  const details = person();
  const weak = await c.post('auth/otp', { purpose: 'register', ...details, password: 'weak', confirm: 'weak' });
  assert.equal(weak.status, 400);
  assert.ok(weak.body.fields.password);
  const { body } = await c.post('auth/otp', { purpose: 'register', ...details });
  assert.equal((await c.post('auth/otp', { purpose: 'register', ...details })).status, 429, 'resend has to wait');
  const wrong = body.testOtp === '000000' ? '111111' : '000000';
  assert.equal((await c.post('auth/register', { ...details, otp: wrong })).status, 400);
  assert.equal((await sql.query('select 1 from users where mobile = $1', [details.mobile])).length, 0);
  assert.equal((await c.post('auth/register', { ...details, password: 'weak', confirm: 'weak', otp: body.testOtp })).status, 400);
  const created = await c.post('auth/register', { ...details, otp: body.testOtp });
  assert.equal(created.status, 201);
  assert.match(created.cookies.find((x) => x.startsWith('bb_session=')), /HttpOnly.*SameSite=lax/i);
  const [saved] = await sql.query('select password_hash from users where mobile = $1', [details.mobile]);
  assert.match(saved.password_hash, /^\$2[aby]\$/);
  assert.equal((await client().post('auth/register', { ...details, otp: body.testOtp })).status, 409);
});
test('five wrong guesses end an OTP', async () => {
  const c = client();
  const details = person();
  const { body } = await c.post('auth/otp', { purpose: 'register', ...details });
  const wrong = body.testOtp === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await c.post('auth/register', { ...details, otp: wrong })).status, 400);
  assert.equal((await c.post('auth/register', { ...details, otp: body.testOtp })).status, 400);
});
test('login by email or mobile; wrong passwords and other sites are refused', async () => {
  const { email, mobile } = asha.details;
  for (const login of [email.toUpperCase(), `+91${mobile}`]) assert.equal((await client().post('auth/login', { login, password: PASSWORD })).status, 200);
  assert.equal((await client().post('auth/login', { login: email, password: 'Wrong#Pass1' })).status, 401);
  assert.equal((await client().post('auth/login', { login: email, password: PASSWORD }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await client().call('PATCH', 'me', { name: 'Someone' })).status, 401);
});
test('a stranger is never shown a login OTP, and cannot tell whether the number exists', async () => {
  const known = await client().post('auth/otp', { purpose: 'login', contact: asha.details.mobile });
  const unknown = await client().post('auth/otp', { purpose: 'login', contact: person().mobile });
  assert.deepEqual(known.body, unknown.body);
  assert.equal(known.body.testOtp, null);
});
test('on their own browser a customer can reset the password, which ends other sessions', async () => {
  const c = await join();
  const elsewhere = client();
  await elsewhere.post('auth/login', { login: c.details.mobile, password: PASSWORD });
  await c.post('auth/logout');
  assert.equal((await c.call('PATCH', 'me', {})).status, 401);
  const { body } = await c.post('auth/otp', { purpose: 'reset', contact: c.details.mobile });
  assert.match(body.testOtp, /^\d{6}$/);
  assert.equal((await c.post('auth/reset', { contact: c.details.mobile, otp: body.testOtp, password: 'New#Honey77', confirm: 'New#Honey77' })).status, 200);
  assert.equal((await elsewhere.call('PATCH', 'me', {})).status, 401);
  assert.equal((await client().post('auth/login', { login: c.details.mobile, password: PASSWORD })).status, 401);
});

test('checkout: a phone number and OTP make an account, and only its own browser sees the next OTP', async () => {
  const c = client();
  const { mobile } = person();
  const ask = { method: 'mobile', mobile };
  assert.equal((await c.post('auth/checkout', { ...ask, mobile: '12345' })).status, 400);
  const { body } = await c.post('auth/checkout', ask);
  assert.equal(body.isNew, true);
  assert.ok((await c.post('auth/checkout', { ...ask, otp: body.testOtp })).body.fields.name, 'a name is needed');
  assert.ok((await c.post('auth/checkout', { ...ask, name: 'Mina', otp: body.testOtp === '000000' ? '111111' : '000000' })).body.fields.otp);
  assert.equal((await sql.query('select 1 from users where mobile = $1', [mobile])).length, 0);
  assert.equal((await c.post('auth/checkout', { ...ask, name: 'Mina', otp: body.testOtp })).status, 201);
  const address = (await c.post('addresses', { label: 'Home', line: '12 Test Lane', area: 'Model Town' })).body.id;
  assert.equal((await c.post('orders', { ...order(asha), addressId: address, mobile, method: 'cod' })).status, 201);

  const stranger = await client().post('auth/checkout', ask);
  assert.deepEqual([stranger.status, stranger.body.isNew, stranger.body.testOtp], [200, false, null]);
  assert.equal((await client().post('auth/login', { login: mobile, password: PASSWORD })).status, 401, 'no password yet');
  // A first password needs no old one; after that the old one is needed.
  assert.equal((await c.post('me/password', { password: PASSWORD, confirm: PASSWORD })).status, 200);
  assert.equal((await c.post('me/password', { password: PASSWORD, confirm: PASSWORD })).status, 400);
  assert.equal((await client().post('auth/login', { login: mobile, password: PASSWORD })).status, 200);
  assert.equal((await c.call('PATCH', 'me', { name: 'Mina B', email: '' })).status, 200, 'email stays optional');
});
test('checkout: email needs a strong password, or the right one, before any OTP is shown', async () => {
  const c = client();
  const { email } = person();
  emails.push(email);
  const ask = { method: 'email', email, password: PASSWORD };
  assert.ok((await c.post('auth/checkout', { ...ask, password: 'weak' })).body.fields.password);
  const { body } = await c.post('auth/checkout', ask);
  assert.equal((await c.post('auth/checkout', { ...ask, name: 'Tara', otp: body.testOtp })).status, 201);
  const [saved] = await sql.query('select mobile, password_hash from users where lower(email) = $1', [email]);
  assert.equal(saved.mobile, null);
  assert.match(saved.password_hash, /^\$2[aby]\$/);

  const guess = await client().post('auth/checkout', { ...ask, password: 'Wrong#Pass1' });
  assert.equal(guess.status, 401);
  assert.equal(guess.body.testOtp, undefined);
  const laptop = client();
  const known = await laptop.post('auth/checkout', ask);
  assert.deepEqual([known.status, known.body.isNew], [200, false]);
  assert.equal((await laptop.post('auth/checkout', { ...ask, password: 'Wrong#Pass1', otp: known.body.testOtp })).status, 401, 'the OTP alone is not enough');
  assert.equal((await laptop.post('auth/checkout', { ...ask, otp: known.body.testOtp })).status, 200);
  assert.equal((await laptop.call('PATCH', 'me', {})).status, 200);
});

// --- cart, coupons, orders -------------------------------------------------------

test('the server prices the cart from its own menu', async () => {
  const { body } = await asha.post('quote', cart({ addressId: asha.address }));
  // 2 × (100 + 50 + 20) = 340; + 17 delivery + 5 platform + 17 tax
  assert.deepEqual([body.subtotal, body.deliveryFee, body.platformFee, body.taxes, body.discount, body.total], [340, 17, 5, 17, 0, 379]);
  assert.deepEqual(body.lines[0].optionLabels, ['Large', 'Cheese']);
  assert.equal(body.problem, null);
});
test('made-up choices, quantities and foreign dishes are not accepted', async () => {
  const quote = (item) => asha.post('quote', { restaurantId: restaurant, items: [{ key: 'x', dishId: dish, quantity: 1, options: {}, ...item }] });
  assert.deepEqual((await quote({ options: { size: ['free'] } })).body.dropped, ['x']);
  assert.deepEqual((await quote({ dishId: 1 })).body.dropped, ['x']);
  for (const quantity of [0, -1, 1.5, 21]) assert.equal((await quote({ quantity })).status, 400);
  assert.match((await quote({ dishId: second })).body.problem, /₹60 more/);
});
test('coupons explain why they do not apply', async () => {
  const message = async (who, couponCode) => (await who.post('quote', cart({ couponCode }))).body.coupon;
  assert.match((await message(asha, 'NOPE')).message, /recognise/);
  assert.equal((await message(asha, `big${suffix}`)).message, 'Minimum order value of ₹500 required.');
  assert.match((await message(asha, `OLD${suffix}`)).message, /expired/);
  assert.match((await message(client(), `FIRST${suffix}`)).message, /Log in/);
  assert.equal((await message(asha, `FIRST${suffix}`)).applied, true);
  const other = await asha.post('quote', { restaurantId: 103, items: [{ key: 'x', dishId: 10301, quantity: 1, options: {} }], couponCode: `FIRST${suffix}` });
  assert.match(other.body.coupon.message, /Only valid at/);
});
test('an order needs a login, an address and the agreed total', async () => {
  assert.equal((await client().post('orders', order(asha))).status, 401);
  assert.equal((await ravi.post('orders', order(asha))).status, 400, 'someone else’s address');
  assert.equal((await asha.post('orders', order(asha, { expectedTotal: 1 }))).status, 409);
  await sql.query("update restaurants set opens_at = (now() at time zone 'Asia/Kolkata')::time + interval '1 hour', closes_at = (now() at time zone 'Asia/Kolkata')::time + interval '2 hours' where id = $1", [restaurant]);
  assert.match((await asha.post('orders', order(asha))).body.error, /closed right now/);
  await sql.query("update restaurants set opens_at = '00:00', closes_at = '00:00' where id = $1", [restaurant]);
});
test('order, payment, delivery and one verified review', async () => {
  const request = order(asha, { couponCode: `FIRST${suffix}`, expectedTotal: 377 - 50 });
  // Two taps at once make one order.
  const [one, two] = await Promise.all([asha.post('orders', request), asha.post('orders', request)]);
  assert.equal(one.status, 201, one.body.error);
  assert.equal(two.body.number, one.body.number);
  const { number } = one.body;
  assert.match(number, /^BB-\d{4}-\d{6}$/);
  assert.deepEqual(await status(number), { status: 'payment_pending', payment: 'pending' });

  assert.equal((await asha.post(`orders/${number}/advance`, { from: 'payment_pending' })).status, 409, 'unpaid orders do not move');
  assert.equal((await ravi.post(`orders/${number}/pay`, { method: 'upi', outcome: 'success' })).status, 409, 'not their order');
  await asha.post(`orders/${number}/pay`, { method: 'upi', outcome: 'failure' });
  assert.deepEqual(await status(number), { status: 'payment_pending', payment: 'failed' });
  assert.equal((await asha.post(`orders/${number}/pay`, { method: 'credit_card', outcome: 'success' })).status, 200);
  assert.deepEqual(await status(number), { status: 'placed', payment: 'paid' });
  assert.equal((await asha.post(`orders/${number}/pay`, { method: 'upi', outcome: 'success' })).status, 409, 'cannot pay twice');

  const review = { restaurantId: restaurant, orderNumber: number, customerName: 'Asha', overallRating: 4, wouldRecommend: true, wouldOrderAgain: 'yes', dishRatings: [{ dishId: dish, aspects: { taste: 5, freshness: 4, portion: 4, packaging: 4 } }] };
  assert.equal((await asha.post('reviews', review)).status, 409, 'not delivered yet');
  for (const from of ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'out_for_delivery']) {
    assert.equal((await asha.post(`orders/${number}/advance`, { from })).status, 200, from);
    if (from === 'accepted') assert.equal((await asha.post(`orders/${number}/cancel`)).status, 409, 'too late to cancel');
  }
  assert.equal((await status(number)).status, 'delivered');

  assert.equal((await client().post('reviews', review)).status, 401);
  assert.equal((await ravi.post('reviews', review)).status, 404);
  assert.equal((await asha.post('reviews', { ...review, dishRatings: [{ dishId: second, rating: 5 }] })).status, 404, 'a dish they did not order');
  assert.equal((await asha.post('reviews', review)).status, 201);
  assert.equal((await asha.post('reviews', review)).status, 409, 'one review per order');
  const page = await (await fetch(`${BASE}/api/restaurants/${restaurant}`)).json();
  assert.equal(page.averageRating, 4);
  assert.equal(page.reviews[0].isVerified, true);
  assert.equal(page.dishes.find((d) => d.id === dish).averageRating, 4.3);

  const again = await asha.post('quote', cart({ couponCode: `FIRST${suffix}` }));
  assert.match(again.body.coupon.message, /first BiteBee order/);
});
test('cash on delivery is placed at once and can be cancelled before cooking', async () => {
  const { body } = await ravi.post('orders', order(ravi, { method: 'cod' }));
  assert.deepEqual(await status(body.number), { status: 'placed', payment: 'pending' });
  assert.equal((await asha.post(`orders/${body.number}/cancel`)).status, 409);
  assert.equal((await ravi.post(`orders/${body.number}/cancel`)).status, 200);
  assert.deepEqual(await status(body.number), { status: 'cancelled', payment: 'cancelled' });
});
test('reviews sort and filter; samples are labelled and only count at demo restaurants', async () => {
  const add = (name, stars, days, sample = false, comment = null) =>
    sql.query("insert into reviews (restaurant_id, customer_name, overall_rating, comment, would_recommend, would_order_again, created_at, is_sample) values ($1, $2, $3, $4, true, 'yes', now() - make_interval(days => $5), $6)", [restaurant, name, stars, comment, days, sample]);
  await sql.query('delete from reviews where restaurant_id = $1', [restaurant]);
  await Promise.all([add('Old five', 5, 9), add('Middle one', 1, 5, false, 'Cold food'), add('Newest three', 3, 1), add('Example', 5, 20, true)]);
  const names = async (query) => (await (await fetch(`${BASE}/api/restaurants/${restaurant}/reviews?${query}`)).json()).reviews.map((r) => r.customerName);
  assert.deepEqual(await names(''), ['Newest three', 'Middle one', 'Old five', 'Example']);
  assert.deepEqual(await names('sort=oldest'), ['Example', 'Old five', 'Middle one', 'Newest three']);
  assert.deepEqual(await names('sort=highest'), ['Old five', 'Example', 'Newest three', 'Middle one']);
  assert.deepEqual(await names('sort=lowest'), ['Middle one', 'Newest three', 'Old five', 'Example']);
  assert.deepEqual(await names('stars=1'), ['Middle one']);
  assert.deepEqual(await names('comments=1'), ['Middle one']);
  assert.deepEqual(await names('verified=1'), []);
  for (const bad of ['sort=random', 'stars=6', 'page=0']) assert.equal((await fetch(`${BASE}/api/restaurants/${restaurant}/reviews?${bad}`)).status, 400);
  const page = async () => (await fetch(`${BASE}/api/restaurants/${restaurant}`)).json();
  assert.equal((await page()).averageRating, 3);
  await sql.query('update restaurants set is_demo = true where id = $1', [restaurant]);
  assert.equal((await page()).averageRating, 3.5);
});
