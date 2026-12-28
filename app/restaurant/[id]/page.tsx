import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Header } from '@/components/Header';
import { Photo } from '@/components/Photo';
import { RatingDistribution, RatingSummary } from '@/components/RatingSummary';
import { ReviewList } from '@/components/ReviewList';
import { SampleReviews } from '@/components/SampleReviews';
import { StarShape } from '@/components/Stars';
import { getRestaurantPage } from '@/lib/restaurants';
import { pageTitle } from '@/lib/title';
import { parseId } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

const load = cache(async (rawId: string) => {
  const id = parseId(rawId);
  return id ? getRestaurantPage(id) : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await load((await params).id);
  if (!page) return { title: 'Not found' };
  return { title: pageTitle(`${page.name} reviews`), description: `Ratings and reviews from people who ate at ${page.name}, ${page.area}.` };
}

export default async function RestaurantPage({ params }: Props) {
  const page = await load((await params).id);
  if (!page) notFound();

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl pb-20 sm:px-8">
        <div className="relative aspect-[16/10] overflow-hidden bg-sand sm:aspect-[21/9] sm:rounded-3xl">
          <Photo
            src={page.heroImage}
            alt={`Food served at ${page.name}`}
            note={page.heroImageNote}
            sizes="(min-width: 1152px) 1088px, 100vw"
            priority
          />
        </div>

        <div className="grid gap-x-14 gap-y-8 px-5 pt-7 sm:px-0 sm:pt-10 lg:grid-cols-[1fr_22rem]">
          <div>
            <h1 className="text-4xl leading-tight font-extrabold sm:text-6xl">{page.name}</h1>
            <p className="mt-2 text-lg text-muted">
              {page.cuisine} • {page.area}
            </p>
          </div>

          <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-label="Rating summary">
            <div className="grid gap-6 lg:sticky lg:top-8">
              <RatingSummary page={page} />
              <Link href={`/review/${page.id}`} className="btn btn-primary">
                Write a Review
              </Link>
              <RatingDistribution page={page} />
            </div>
          </aside>

          <div className="grid content-start gap-14">
            {page.dishes.length > 0 && (
              <section aria-labelledby="dishes">
                <h2 id="dishes" className="text-2xl font-bold">
                  Dishes
                </h2>
                <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3">
                  {page.dishes.map((dish) => (
                    <li key={dish.id}>
                      <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
                        <Photo
                          src={dish.imageUrl}
                          alt={dish.name}
                          note={dish.imageNote}
                          sizes="(min-width: 1024px) 215px, (min-width: 640px) 31vw, 46vw"
                        />
                      </div>
                      <h3 className="mt-3 text-lg leading-snug font-semibold">{dish.name}</h3>
                      {dish.description && <p className="mt-0.5 text-muted">{dish.description}</p>}
                      {dish.averageRating !== null && (
                        <p className="mt-1 flex items-center gap-1.5">
                          <StarShape className="size-4 text-star" />
                          <span className="font-semibold">
                            {dish.averageRating.toFixed(1)}
                            <span className="sr-only"> out of 5</span>
                          </span>
                          <span className="text-muted">
                            {dish.ratingCount} {dish.ratingCount === 1 ? 'rating' : 'ratings'}
                          </span>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="reviews">
              <h2 id="reviews" className="mb-5 text-2xl font-bold">
                Customer reviews
              </h2>
              {page.reviews.length ? (
                <ReviewList restaurantId={page.id} initial={page.reviews} total={page.totalReviews} />
              ) : (
                <>
                  <p className="mb-7 max-w-prose text-lg text-muted">
                    Nobody has reviewed {page.name} yet. The samples below show what a review looks like. They aren’t from
                    customers and don’t count towards the rating.
                  </p>
                  <SampleReviews dishes={page.dishes} />
                </>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
