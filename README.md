# TasteBite

Restaurant reviews in three short steps. TasteBite is both the app and the restaurant being reviewed.

- `/restaurant/1` shows the live rating, distribution, dishes and reviews (`/` redirects here).
- `/review/1` is the three-step form: name and food rating, optional dish ratings and photos, then two questions.

Built with Next.js 15, TypeScript, Tailwind CSS, Neon Postgres (raw SQL) and Vercel Blob for photos.

## Run it

Needs Node 22.

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in. `.env` is ignored by git; never commit it.
3. `npm run db:setup` creates the tables and seeds the restaurant. It only adds what is missing.
4. `npm run dev`

Without `BLOB_READ_WRITE_TOKEN`, everything works except photo uploads, which show their retry message.

## Test it

With the app running, `npm test`. The API tests create temporary restaurants and delete them afterwards, so real ratings are untouched. To test another deployment that uses the same database, set `BASE_URL`. Set `TEST_PHOTOS=1` to include photo storage.

## API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/restaurants/[id]` | Restaurant, dishes, computed ratings and the newest 20 reviews |
| `GET /api/restaurants/[id]/dishes` | Dishes with their average ratings |
| `GET /api/restaurants/[id]/reviews?page=2` | Older reviews, 20 per page |
| `POST /api/reviews` | Submit a review; returns `201 { success, reviewId }` |
| `POST /api/review-media` | Upload one dish photo (`file`, `dishId`); returns `201 { mediaRef, url }` |
| `DELETE /api/review-media?ref=` | Remove a photo that has not been submitted yet |

Errors are `{ "error": "Plain-English reason" }` with status 400, 404, 413, 429 or 500.

`POST /api/reviews` takes the request shown in the PRD, plus an optional `submissionId` (a UUID). Sending the same `submissionId` again returns the original review instead of saving a second one.

## How it works

- **Ratings are computed, never stored.** `lib/restaurants.ts` holds the queries. The overall average uses only the step 1 rating.
- **Sample reviews** (`components/SampleReviews.tsx`) appear, labelled, only while a restaurant has no reviews. They are never saved or counted.
- **A review saves completely or not at all.** `lib/reviews.ts` writes the review, dish ratings and photos in one statement. Foreign keys stop a dish from another restaurant being rated.
- **Photos** are re-encoded on the server, which rejects anything that is not an image and strips location data. Limits: one per dish; JPEG, PNG or WebP; 4 MB after the browser shrinks it. Photos that are never submitted are deleted after 24 hours, the next time someone uploads.
- **Rate limits** are 20 reviews and 60 uploads per connection every 10 minutes, counted against a one-way hash of the address.

## Changing the menu or images

Edit the `restaurants` and `dishes` rows in Neon. Set a dish's `active` to `false` to retire it. The current images are stock photos from Unsplash and are labelled as such; when you replace one, clear its `image_note` (or `hero_image_note`) to remove the label. New image files go in `public/images`.

The logo is `public/images/tastebite-logo.png` (transparent). The bee from it is the browser icon (`app/icon.png`, `app/apple-icon.png`) and the missing-photo placeholder.
