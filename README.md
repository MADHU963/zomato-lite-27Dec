# BiteBee

*A little bite of happiness.* A food ordering and restaurant review app: find a restaurant, customise dishes, apply a coupon, check out, follow the order and review it.

It is a demo. Every restaurant except TasteBite is fictional and labelled so. Payments and deliveries are simulated and labelled so, one-time passwords (OTPs) are shown on screen instead of being sent, and delivery areas use approximate coordinates in Ludhiana.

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
| `/register`, `/login`, `/forgot-password`, `/profile` | Accounts |

## Where things are

| File | Holds |
| --- | --- |
| `db/schema.sql`, `db/demo-data.mjs` | Tables; the demo restaurants, menus, sample reviews and coupons |
| `lib/pricing.ts`, `lib/coupons.ts` | The only place money is worked out. The browser's numbers are never trusted |
| `lib/orders.ts` | Creating, paying, moving, cancelling orders |
| `lib/auth.ts`, `lib/account.ts` | Sessions, OTPs; password, mobile and email rules |
| `lib/catalog.ts` | Listings, search, filters, sorting |
| `lib/restaurants.ts`, `lib/reviews.ts` | Reading and saving reviews; ratings are always computed, never stored |
| `lib/places.ts` | Delivery areas, distances, the 12 km limit |

## Rules worth knowing

- **Sample reviews** are rows with `is_sample`, always labelled. They count towards a rating only at the fictional restaurants, never at TasteBite.
- **Verified reviews** need the customer's own delivered order, once per order. A dish's rating is the average of taste, freshness, portion size and packaging.
- **Passwords** are hashed with bcrypt. Session tokens and OTPs are stored only as hashes. Card numbers, CVVs and UPI PINs are never asked for.
- **Checkout** asks anyone not signed in for a phone number and OTP, or an email, password and OTP. New customers get an account; it may have only one of the two contacts, and a phone account has no password until one is set in Profile.
- **Test OTPs** for signing in to an existing account appear only on a browser where that customer has logged in before. At checkout by email, the right password is also enough. Otherwise anyone could type a number and take over the account.
- **An order is paid only on the server**, from a payment record. One restaurant per order, and one first-order offer per customer.
- **Rate limits** count against one-way hashes, in 10-minute windows.

## Before real customers

- Connect SMS and email providers in `issueOtp` (`lib/auth.ts`) and stop returning `testOtp`.
- Replace `settlePayment` (`lib/orders.ts`) with a payment gateway's verified webhook.
- Replace the "Simulate next step" control with updates from the restaurant and rider.

## Images

TasteBite’s full logo is `public/images/tastebite-logo.png`. Food photos are from Unsplash, stored in `public/images/food` by `scripts/fetch-photos.mjs`. The five BiteBee logos are in `public/brand`, and the restaurant logos in `public/logos`.
