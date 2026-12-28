# BiteBee

*A little bite of happiness.* A food ordering and restaurant review app for 23 Indian cities: say where you are, find a restaurant that delivers there, customise dishes, apply a coupon, check out, follow the order and review it.

It is a demo. Every restaurant except TasteBite is fictional and labelled so. Payments and deliveries are simulated and labelled so, one-time passwords (OTPs) are shown on screen, marked as test codes, until an email or SMS provider is connected. The cities, delivery areas and coordinates are samples, so distances and delivery times are estimates.

Built with Next.js 15, TypeScript, Tailwind CSS, Neon Postgres (raw SQL) and Vercel Blob for review photos.

## Run it

Needs Node 22.

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in. `.env` is ignored by git; never commit it.
3. `npm run db:setup` creates the tables and loads the demo catalogue. Run it again after editing the catalogue. It never touches accounts, orders or customers' reviews.
4. `npm run dev`

Without `BLOB_READ_WRITE_TOKEN`, everything works except photo uploads, which show their retry message.

## Test it

With the app running, `npm test`. The tests create temporary restaurants and customers and delete them afterwards. To test another deployment that uses the same database, set `BASE_URL`. Set `TEST_PHOTOS=1` to include photo storage.

## Pages

| Page | What it does |
| --- | --- |
| `/`, `/explore`, `/offers` | Discover, search, filter and sort; coupons |
| `/restaurant/[id]` | Offers, menu, ratings, and reviews with sorting and filters |
| `/review/[id]` | The original three-step review, open to anyone |
| `/cart`, `/checkout`, `/orders/[number]/pay` | Cart, the customer's details, address and payment simulation |
| `/orders`, `/orders/[number]`, `/orders/[number]/review` | History, tracking, verified review |
| `/register`, `/login`, `/forgot-password`, `/profile` | Accounts, verified contacts, saved addresses |

## Where things are

| File | Holds |
| --- | --- |
| `db/schema.sql` | Tables |
| `db/cities.mjs`, `db/pincodes.json` | Cities and their localities; PIN codes and the locality each belongs to |
| `db/restaurants.mjs`, `db/menus.mjs`, `db/demo-data.mjs` | Restaurants, delivery areas and coupons by city; menus by type of kitchen; Ludhiana and the sample reviews |
| `lib/pricing.ts`, `lib/coupons.ts` | The only place money is worked out. The browser's numbers are never trusted |
| `lib/orders.ts` | Creating, paying, moving, cancelling orders |
| `lib/auth.ts`, `lib/account.ts`, `lib/otp-delivery.ts` | Sessions, OTPs; password, mobile and email rules; sending OTPs |
| `lib/catalog.ts` | Listings, search, filters, sorting |
| `lib/restaurants.ts`, `lib/reviews.ts` | Reading and saving reviews; ratings are always computed, never stored |
| `lib/places.ts`, `lib/locations.ts`, `lib/place.ts` | Distances and the one rule for who delivers where; the list of cities; the customer's chosen location |
| `components/Location.tsx` | The location pop-up and the warning before a cart is lost |

## Rules worth knowing

- **Where a restaurant delivers** is decided by `serves` in `lib/places.ts`, from its rows in `restaurant_service_areas`: a locality, a PIN code or a radius, always within its own city. Listings, menus, prices and orders all use it, on the server.
- **The chosen location** is kept in a cookie and on the account. Changing it re-prices the cart, and asks first if the cart's restaurant doesn't deliver to the new place.
- **Adding a city** means adding it to `db/cities.mjs` and its restaurants to `db/restaurants.mjs`, then running `npm run db:setup`. No other code changes.
- **City coupons** are checked on the server for city, restaurant, minimum, dates and uses per customer.
- **Sample reviews** are rows with `is_sample`, always labelled. They count towards a rating only at the fictional restaurants, never at TasteBite.
- **Verified reviews** need the customer's own delivered order, once per order. A dish's rating is the average of taste, freshness, portion size and packaging.
- **Passwords** are hashed with bcrypt. Session tokens and OTPs are stored only as hashes. Card numbers, CVVs and UPI PINs are never asked for.
- **A new account** needs its email address and its mobile number each verified with their own OTP. OTPs expire after 5 minutes, allow 5 guesses and can be resent after 30 seconds.
- **Checkout** signs returning customers in with a phone number and OTP, or an email, password and OTP. New ones create their account there.
- **Test OTPs** for signing in to an existing account appear only on a browser where that customer has logged in before. At checkout by email, the right password is also enough. Otherwise anyone could type a number and take over the account.
- **An order is paid only on the server**, from a payment record. One restaurant per order, and one first-order offer per customer.
- **Rate limits** count against one-way hashes, in 10-minute windows.

## Before real customers

- Set the email (Gmail or Resend) and SMS (Twilio) variables from `.env.example` and remove `OTP_TEST_MODE`. OTPs are then sent and never appear in a response. Without either, no OTP is issued.
- Once real email is on, run the tests only against a local or preview copy: they use made-up addresses and read OTPs from the response.
- Set `GOOGLE_MAPS_API_KEY` for full address search, and replace the sample coordinates and delivery areas.
- Replace `settlePayment` (`lib/orders.ts`) with a payment gateway's verified webhook.
- Replace the "Simulate next step" control with updates from the restaurant and rider.

## Images

TasteBite’s full logo is `public/images/tastebite-logo.png`. Food photos are from Unsplash, stored in `public/images/food` by `scripts/fetch-photos.mjs`. A few regional dishes have drawings because there was no honest photo. The five BiteBee logos are in `public/brand`, and the restaurant logos in `public/logos`.

## PIN codes

`db/pincodes.json` is derived from the All India Pincode Directory published by the Department of Posts on data.gov.in (Government Open Data License – India).
