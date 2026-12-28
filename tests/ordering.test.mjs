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
import { distanceKm, searchPlaces, serves } from '../lib/places.ts';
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
const wrongCode = (otp) => (otp === '000000' ? '111111' : '000000');
/** Verifies one contact with its own OTP. Returns the proof to register with. */
async function prove(c, contact, purpose = 'register') {
  const { body } = await c.post('auth/otp', { purpose, contact });
  assert.match(body.testOtp, /^\d{6}$/);
  const { status, body: done } = await c.post('auth/verify', { purpose, contact, otp: body.testOtp });
  assert.equal(status, 200);
  return done.proof;
}
const HOME = { label: 'Home', line: '12 Test Lane', localityId: 102, pincode: '141002' };
async function join() {
  const c = client();
  const details = person();
  const [emailProof, mobileProof] = await Promise.all([prove(c, details.email), prove(c, details.mobile)]);
  assert.equal((await c.post('auth/register', { ...details, emailProof, mobileProof })).status, 201);
  const address = await c.post('addresses', HOME);
  assert.equal(address.status, 201, JSON.stringify(address.body));
  return Object.assign(c, { details, address: address.body.id });
}
const cart = (extra) => ({ restaurantId: restaurant, items: [{ key: 'a', dishId: dish, quantity: 2, options: { size: ['l'], extras: ['cheese'] } }], ...extra });
const order = (who, extra) => ({ ...cart(), clientKey: randomUUID(), addressId: who.address, customerName: 'Test Customer', mobile: who.details.mobile, method: 'upi', expectedTotal: 379, ...extra });
const status = async (number) => (await sql.query('select status, payment_status as payment from orders where number = $1', [number]))[0];

before(async () => {
  restaurant = (await sql.query("insert into restaurants (name, cuisine, area, lat, lng, delivery_fee, min_order, city_id) values ('Temporary ordering test', 'Test', 'Test', 30.8885, 75.8462, 17, 100, 1) returning id"))[0].id;
  await sql.query('insert into restaurant_service_areas (restaurant_id, delivery_radius_km) values ($1, 7)', [restaurant]);
  [dish, second] = (await sql.query("insert into dishes (restaurant_id, name, price, options) values ($1, 'Pizza', 100, $2), ($1, 'Tea', 40, '[]') returning id", [restaurant, JSON.stringify(OPTIONS)])).map((r) => r.id);
  await sql.query(
    `insert into restaurant_coupons (code, title, kind, value, min_order, restaurant_id, first_order_only, expires_at) values
     ($1, 'First', 'flat', 50, 0, $4, true, now() + interval '1 day'), ($2, 'Big', 'percent', 10, 500, $4, false, now() + interval '1 day'), ($3, 'Old', 'flat', 10, 0, $4, false, now() - interval '1 day')`,
    [`FIRST${suffix}`, `BIG${suffix}`, `OLD${suffix}`, restaurant],
  );
  [asha, ravi] = await Promise.all([join(), join()]);
});
after(async () => {
  await sql.query('delete from user_addresses where user_id in (select id from users where mobile = any($1::text[]))', [mobiles]);
  await sql.query('delete from users where mobile = any($1::text[]) or lower(email) = any($2::text[])', [mobiles, emails]);
  await sql.query('delete from otp_codes where mobile = any($1::text[])', [[...mobiles, ...emails, ...mobiles.map((m) => `test-${m}@example.com`)]]);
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
test('distance, search and redirects', () => {
  assert.equal(distanceKm({ lat: 30.9, lng: 75.8 }, { lat: 30.9, lng: 75.8 }), 0);
  assert.ok(Math.abs(distanceKm({ lat: 28.6139, lng: 77.209 }, { lat: 19.076, lng: 72.8777 }) - 1148) < 10);
  assert.ok(matches('burgers', 'Classic Burger') && matches('biry', 'Veg Biryani') && !matches('egg', 'Veg Biryani'));
  assert.deepEqual(['/orders', '//evil.example', '/\\evil.example', 'https://evil.example', null].map(safeNext), ['/orders', '/', '/', '/', '/']);
});
test('a coupon never takes off more than the food costs', () => {
  const coupon = { kind: 'flat', value: 100, minOrder: 0, maxDiscount: null, restaurantId: null, cityId: null, customerLimit: null, firstOrderOnly: false, unavailable: null };
  assert.equal(applyCoupon(coupon, { restaurantId: 1, subtotal: 60, deliveryFee: 20, hasOrderedBefore: false }).discount, 60);
});

// --- accounts ------------------------------------------------------------------

test('an account is only made once the email and the mobile number are both verified', async () => {
  const c = client();
  const details = person();
  const register = (extra) => c.post('auth/register', { ...details, ...extra });
  assert.ok((await register({ password: 'weak', confirm: 'weak' })).body.fields.password);
  assert.deepEqual((await register()).body.unverified, ['email', 'mobile']);

  const sent = await c.post('auth/otp', { purpose: 'register', contact: details.email });
  assert.equal(sent.body.to, 't***@example.com');
  assert.equal(sent.body.test, true, 'marked as a test OTP');
  assert.equal((await c.post('auth/otp', { purpose: 'register', contact: details.email })).status, 429, 'resend has to wait');
  const check = (otp) => c.post('auth/verify', { purpose: 'register', contact: details.email, otp });
  assert.equal((await check(wrongCode(sent.body.testOtp))).status, 400);
  const emailProof = (await check(sent.body.testOtp)).body.proof;
  assert.equal((await check(sent.body.testOtp)).status, 400, 'an OTP works once');
  assert.deepEqual((await register({ emailProof })).body.unverified, ['mobile']);

  const mobileProof = await prove(c, details.mobile);
  assert.deepEqual((await register({ emailProof: mobileProof, mobileProof: emailProof })).body.unverified, ['email', 'mobile'], 'proofs belong to their contact');
  assert.equal((await sql.query('select 1 from users where mobile = $1', [details.mobile])).length, 0);
  const created = await register({ emailProof, mobileProof });
  assert.equal(created.status, 201);
  assert.match(created.cookies.find((x) => x.startsWith('bb_session=')), /HttpOnly.*SameSite=lax/i);
  const [saved] = await sql.query('select password_hash, email_verified_at, mobile_verified_at from users where mobile = $1', [details.mobile]);
  assert.match(saved.password_hash, /^\$2[aby]\$/);
  assert.ok(saved.email_verified_at && saved.mobile_verified_at);
  assert.equal((await client().post('auth/register', { ...details, emailProof, mobileProof })).status, 409);
  assert.equal((await client().post('auth/otp', { purpose: 'register', contact: details.mobile })).status, 409, 'no second account');
});
test('five wrong guesses end an OTP, and so does time', async () => {
  const c = client();
  const { email, mobile } = person();
  const { body } = await c.post('auth/otp', { purpose: 'register', contact: mobile });
  const check = (contact, otp) => c.post('auth/verify', { purpose: 'register', contact, otp });
  for (let i = 0; i < 5; i++) assert.equal((await check(mobile, wrongCode(body.testOtp))).status, 400);
  assert.equal((await check(mobile, body.testOtp)).status, 400);
  const late = await c.post('auth/otp', { purpose: 'register', contact: email });
  await sql.query("update otp_codes set expires_at = now() - interval '1 second' where mobile = $1", [email]);
  assert.match((await check(email, late.body.testOtp)).body.error, /expired/);
  const stored = await sql.query('select code_hash from otp_codes where mobile = any($1::text[])', [[email, mobile]]);
  assert.ok(stored.every((o) => !o.code_hash.includes(body.testOtp) && !o.code_hash.includes(late.body.testOtp)), 'only hashes are stored');
});
test('a changed email is only saved once verified', async () => {
  const c = await join();
  const next = `new-${c.details.email}`;
  emails.push(next);
  await c.call('PATCH', 'me', { email: next });
  const email = async () => (await sql.query('select email from users where mobile = $1', [c.details.mobile]))[0].email;
  assert.equal(await email(), c.details.email);
  await prove(c, next, 'contact');
  assert.equal(await email(), next);
  assert.equal((await c.post('auth/otp', { purpose: 'contact', contact: asha.details.mobile })).status, 409, 'someone else’s number');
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
  assert.deepEqual({ ...known.body, to: '' }, { ...unknown.body, to: '' });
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

test('checkout: phone and OTP signs in a known customer; someone new is sent to sign up', async () => {
  const ask = { method: 'mobile', mobile: ravi.details.mobile };
  assert.equal((await client().post('auth/checkout', { ...ask, mobile: '12345' })).status, 400);
  assert.deepEqual((await client().post('auth/checkout', { ...ask, mobile: person().mobile })).body, { isNew: true });
  const stranger = await client().post('auth/checkout', ask);
  assert.deepEqual([stranger.status, stranger.body.testOtp], [200, null]);
  const c = await join();
  await c.post('auth/logout');
  const again = { method: 'mobile', mobile: c.details.mobile };
  const { body } = await c.post('auth/checkout', again);
  assert.ok((await c.post('auth/checkout', { ...again, otp: wrongCode(body.testOtp) })).body.fields.otp);
  assert.equal((await c.post('auth/checkout', { ...again, otp: body.testOtp })).status, 200);
  assert.equal((await c.call('PATCH', 'me', {})).status, 200);
});
test('checkout: email needs the right password before any OTP is shown', async () => {
  const { details } = await join();
  const ask = { method: 'email', email: details.email, password: PASSWORD };
  assert.deepEqual((await client().post('auth/checkout', { ...ask, password: '' })).body, { needsPassword: true });
  const guess = await client().post('auth/checkout', { ...ask, password: 'Wrong#Pass1' });
  assert.deepEqual([guess.status, guess.body.testOtp], [401, undefined]);
  const laptop = client();
  const { body } = await laptop.post('auth/checkout', ask);
  assert.equal((await laptop.post('auth/checkout', { ...ask, password: 'Wrong#Pass1', otp: body.testOtp })).status, 401, 'the OTP alone is not enough');
  assert.equal((await laptop.post('auth/checkout', { ...ask, otp: body.testOtp })).status, 200);
  assert.equal((await laptop.call('PATCH', 'me', {})).status, 200);
});

// --- locations ---------------------------------------------------------------------

const page = async (who, path) => (await fetch(`${BASE}${path}`, { headers: { cookie: [...who.jar].map(([k, v]) => `${k}=${v}`).join('; ') } })).text();
/** Ids of the restaurant cards on a page. */
const listed = (html) => [...new Set([...html.matchAll(/href="\/restaurant\/(\d+)" class|class="[^"]*" aria-label="View menu[^"]*" href="\/restaurant\/(\d+)"/g)].map((m) => Number(m[1] ?? m[2])))];

test('the delivery rule: same city, then locality, PIN code or radius', () => {
  const place = { cityId: 4, localityId: 401, pincode: '700064', lat: 22.586, lng: 88.417 };
  const at = (cityId, area) => serves({ cityId, lat: 22.59, lng: 88.42, areas: [{ localityId: null, pincode: null, radiusKm: null, ...area }] }, place);
  assert.deepEqual([at(4, { localityId: 401 }), at(4, { pincode: '700064' }), at(4, { radiusKm: 2 })], [true, true, true]);
  assert.deepEqual([at(4, { localityId: 402 }), at(4, { pincode: '700016' }), at(4, { radiusKm: 0.1 }), at(2, { radiusKm: 50 }), at(4, {})], [false, false, false, false, false]);
});
test('every locality in every city has restaurants, and cities can be searched', async () => {
  const { cities } = await (await fetch(`${BASE}/api/locations`)).json();
  assert.ok(cities.length >= 22);
  assert.ok(cities.reduce((n, c) => n + c.restaurants, 0) >= 150);
  for (const c of cities) assert.ok(c.restaurants >= 10, c.name);
  const rows = await sql.query(`select city_id as "cityId", lat, lng, (select json_agg(json_build_object('localityId', z.locality_id, 'pincode', z.pincode, 'radiusKm', z.delivery_radius_km)) from restaurant_service_areas z where z.restaurant_id = r.id and z.is_active) as areas from restaurants r where listed and operating_status = 'active' and lat is not null`);
  for (const c of cities) for (const l of c.localities) {
    const n = rows.filter((x) => x.areas && serves(x, { ...l, cityId: c.id, localityId: l.id })).length;
    assert.ok(n >= 3, `${l.name}, ${c.name}: ${n}`);
  }
  const best = (q) => searchPlaces(cities, q).localities[0]?.locality.name;
  assert.deepEqual([best('salt lake'), best('700064'), best('koramangala bengaluru')], ['Salt Lake', 'Salt Lake', 'Koramangala']);
  assert.deepEqual(searchPlaces(cities, 'Bangalore').cities.map((c) => c.name), ['Bengaluru']);
});
test('changing city replaces the restaurants, and the choice is remembered', async () => {
  const c = client();
  const seen = {};
  for (const [city, localityId] of [['Kolkata', 401], ['Mumbai', 201], ['Bengaluru', 501]]) {
    const { status, body } = await c.post('location', { localityId });
    assert.deepEqual([status, body.place.city], [200, city]);
    const ids = listed(await page(c, '/explore'));
    assert.ok(ids.length >= 5, `${city}: ${ids}`);
    assert.ok(ids.every((id) => Math.floor(id / 100) === Math.floor(localityId / 100)), `${city}: ${ids}`);
    seen[city] = ids;
  }
  assert.ok((await page(c, '/')).includes('Indiranagar'));
  await c.post('location', { localityId: 401 });
  const pure = listed(await page(c, '/explore?pureVeg=1'));
  const kitchens = await sql.query('select veg_type from restaurants where id = any($1::int[])', [pure]);
  assert.ok(pure.length && kitchens.every((k) => k.veg_type === 'pure_veg'));
  assert.equal((await c.post('location', { localityId: 99999 })).status, 400);
});
test('shared coordinates and PIN codes find the locality; far away is not covered', async () => {
  const find = async (body) => (await client().post('locations/find', body)).body;
  assert.equal((await find({ lat: 22.586, lng: 88.417 })).place.locality, 'Salt Lake');
  assert.equal((await find({ q: '700064' })).place.locality, 'Salt Lake');
  assert.equal((await find({ lat: 8.0, lng: 93.5 })).covered, false);
  assert.match((await find({ q: '999999' })).error, /don’t deliver/);
});
test('restaurants elsewhere and unknown ones each get their own message', async () => {
  const c = client();
  await c.post('location', { localityId: 401 });
  const there = await page(c, '/restaurant/201');
  assert.match(there, /does not currently deliver to/);
  const [{ name }] = await sql.query('select name from restaurants where id = 201');
  assert.match(await page(c, `/explore?q=${encodeURIComponent(name)}`), /doesn’t deliver to/);
  assert.match(await page(c, '/explore?q=zzqqxx'), /We couldn’t find this restaurant on BiteBee yet\./);
});
test('a location that would empty the cart asks first, and the quote follows the location', async () => {
  const c = client();
  await c.post('location', { localityId: 102 });
  assert.equal((await c.post('quote', cart())).body.problem, null);
  const clash = await c.post('location', { localityId: 401, cartRestaurantId: restaurant });
  assert.equal(clash.status, 409);
  assert.equal(clash.body.cartConflict.place, 'Salt Lake, Kolkata');
  assert.equal((await c.post('quote', cart())).body.wrongPlace, false, 'nothing changed yet');
  assert.equal((await c.post('location', { localityId: 101, cartRestaurantId: restaurant })).status, 200, 'still delivered to');
  assert.equal((await c.post('location', { localityId: 401, cartRestaurantId: restaurant, clearCart: true })).status, 200);
  const { body } = await c.post('quote', cart());
  assert.deepEqual([body.wrongPlace, body.distanceKm, body.etaMinutes], [true, null, null]);
  assert.match(body.problem, /does not currently deliver to Salt Lake, Kolkata/);
});
test('addresses in several cities: one default, checked PIN codes, and no order to one out of reach', async () => {
  const c = await join();
  const add = (extra) => c.post('addresses', { label: 'Home', line: '4 Lake Road', localityId: 401, pincode: '700064', ...extra });
  const kolkata = await add({ label: 'Parents’ home', building: 'Block B', landmark: 'City Centre', contact: '9876543210' });
  assert.equal(kolkata.status, 201);
  assert.ok((await add({ pincode: '400050' })).body.fields.pincode, 'a Mumbai PIN code for a Kolkata address');
  assert.ok((await add({ localityId: 0 })).body.fields.localityId);
  assert.ok((await add({ contact: '123' })).body.fields.contact);
  const refused = await c.post('orders', order(c, { addressId: kolkata.body.id }));
  assert.match(refused.body.error, /does not currently deliver to Salt Lake, Kolkata/);
  const defaults = async () => (await c.call('GET', 'addresses')).body.filter((a) => a.isDefault).map((a) => a.id);
  assert.deepEqual(await defaults(), [c.address]);
  assert.equal((await c.call('PATCH', `addresses/${kolkata.body.id}`, {})).status, 200);
  assert.deepEqual(await defaults(), [kolkata.body.id]);
  assert.equal((await ravi.call('PATCH', `addresses/${kolkata.body.id}`, {})).status, 404);
  assert.equal((await c.post('location', { addressId: kolkata.body.id })).body.place.city, 'Kolkata');
  // Kept with the account, for any browser.
  const phone = client();
  await phone.post('auth/login', { login: c.details.mobile, password: PASSWORD });
  assert.match(await page(phone, '/'), /Salt Lake/);
  assert.equal((await c.call('DELETE', `addresses/${kolkata.body.id}`)).status, 204);
  assert.deepEqual(await defaults(), [c.address]);
});
test('a city’s coupon works only there, and only as many times as it allows', async () => {
  const c = client();
  await c.post('location', { localityId: 401 });
  const [food] = await sql.query('select d.id, d.price from dishes d where d.restaurant_id = 401 and d.price is not null and d.active order by d.price desc limit 1');
  const quote = async (couponCode) => (await c.post('quote', { restaurantId: 401, items: [{ key: 'x', dishId: food.id, quantity: 10, options: {} }], couponCode })).body.coupon;
  assert.equal((await quote('KOLKATA50')).applied, true);
  assert.equal((await quote('MUMBAI20')).message, 'Only valid for deliveries in Mumbai.');
  const code = `ONCE${suffix}`;
  await sql.query("insert into restaurant_coupons (code, title, kind, value, min_order, restaurant_id, per_customer_limit, expires_at) values ($1, 'Once', 'flat', 7, 0, $2, 1, now() + interval '1 day')", [code, restaurant]);
  const buyer = await join();
  const buy = () => buyer.post('orders', order(buyer, { couponCode: code, expectedTotal: 372, method: 'cod' }));
  const total = (await buyer.post('quote', cart({ couponCode: code }))).body.total;
  assert.equal(total, 372);
  const results = await Promise.all([buy(), buy()]);
  assert.deepEqual(results.map((x) => x.status === 201).sort(), [false, true], 'two at once still use it once');
  assert.match((await buyer.post('quote', cart({ couponCode: code }))).body.coupon.message, /used this coupon 1 time/);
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
  const other = await asha.post('quote', { restaurantId: 104, items: [{ key: 'x', dishId: 10401, quantity: 1, options: {} }], couponCode: `FIRST${suffix}` });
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
