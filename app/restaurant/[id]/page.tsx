import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { CouponCard } from '@/components/CouponCard';
import { FavouriteButton } from '@/components/FavouriteButton';
import { Icon } from '@/components/Icon';
import { Menu } from '@/components/Menu';
import { Photo } from '@/components/Photo';
import { ScrollRow } from '@/components/ScrollRow';
import { RatingDistribution, RatingSummary } from '@/components/RatingSummary';
import { ReviewList } from '@/components/ReviewList';
import { StarShape } from '@/components/Stars';
import { VegBadge } from '@/components/Veg';
import { getUser } from '@/lib/auth';
import { getCard } from '@/lib/catalog';
import { listCoupons } from '@/lib/coupons';
import { db } from '@/lib/db';
import { getPlace } from '@/lib/place';
import { getRestaurantPage } from '@/lib/restaurants';
import { rupees } from '@/lib/time';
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
  return { title: `${page.name} menu and reviews`, description: `Menu, offers, ratings and reviews for ${page.name}, ${page.area}.` };
}

export default async function RestaurantPage({ params }: Props) {
  const [page, user, place] = await Promise.all([load((await params).id), getUser(), getPlace()]);
  if (!page) notFound();
  // Null for a restaurant that takes reviews but isn't set up for ordering.
  const [card, coupons, saved] = await Promise.all([
    getCard(page.id, place),
    listCoupons(),
    user ? db().query('select 1 from user_favourites where user_id = $1 and restaurant_id = $2', [user.id, page.id]) : [],
  ]);
  const offers = card ? coupons.filter((c) => (!c.restaurantId || c.restaurantId === page.id) && !c.unavailable) : [];
  offers.sort((a, b) => Number(b.restaurantId !== null) - Number(a.restaurantId !== null));
  const hasMenu = card !== null && page.dishes.some((d) => d.price !== null);
  const shop = { id: page.id, name: page.name };

  return (
    <main className="mx-auto max-w-7xl sm:px-8 sm:pt-6">
      <div className="relative aspect-[16/9] overflow-hidden bg-sand sm:aspect-[3/1] sm:rounded-3xl">
        <Photo src={page.heroImage} alt={`Food served at ${page.name}`} note={page.heroImageNote} sizes="(min-width: 1280px) 1216px, 100vw" priority />
      </div>

      <div className="relative z-10 mx-3 -mt-10 sm:mx-6">
        <div className="panel">
          <div className="flex flex-wrap items-start gap-4">
            {card?.logoUrl && <img src={card.logoUrl} alt={`${page.name} logo`} width={80} height={80} className="size-16 rounded-2xl border border-line object-cover sm:size-20" />}
            <div className="min-w-0 flex-1 basis-60">
              <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{page.name}</h1>
              <p className="mt-1 text-lg text-muted">
                {page.cuisine} • {page.area}
              </p>
              {card && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <VegBadge type={card.vegType} />
                  {card.isDemo && <span className="rounded-md bg-blue-soft px-2 py-0.5 text-xs font-semibold text-blue">Demo restaurant (fictional)</span>}
                </div>
              )}
            </div>
            {card && <FavouriteButton restaurantId={page.id} name={page.name} initial={saved.length > 0} signedIn={user !== null} />}
          </div>
          {card && (
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-4 md:grid-cols-4">
              <div>
                <dt className="text-sm text-muted">Rating</dt>
                <dd className="font-semibold">
                  <a href="#reviews" className="roomy inline-flex items-center gap-1 hover:underline">
                    <StarShape className="size-4 text-star" />
                    {page.averageRating?.toFixed(1) ?? 'New'} <span className="font-normal text-muted">({page.totalReviews})</span>
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Delivery</dt>
                <dd className="font-semibold">{card.tooFar ? 'Too far to deliver' : `${card.etaMin}–${card.etaMax} min`}</dd>
                <dd className="text-[0.9375rem]">
                  {card.distanceKm.toLocaleString('en-IN')} km • {card.deliveryFee ? `${rupees(card.deliveryFee)} fee` : 'Free'}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Hours</dt>
                <dd className={`font-semibold ${card.isOpen ? 'text-veg' : 'text-error'}`}>{card.isOpen ? 'Open now' : 'Closed now'}</dd>
                <dd className="text-[0.9375rem]">{card.hours}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Address</dt>
                <dd className="text-[0.9375rem]">{card.address}</dd>
                <dd className="text-[0.9375rem]">Minimum order {rupees(card.minOrder)}</dd>
              </div>
            </dl>
          )}
        </div>
      </div>

      {card?.tooFar && (
        <p className="mx-3 mt-4 rounded-xl bg-blue-soft px-5 py-4 sm:mx-6">
          {page.name} is {card.distanceKm.toLocaleString('en-IN')} km from {place.label}, too far to deliver. You can browse the menu, or change your delivery area at the top to order.
        </p>
      )}

      <nav aria-label="On this page" className="sticky top-[61px] z-20 short:static mt-6 flex gap-2 border-b border-line bg-paper px-5 py-2 sm:top-[65px] sm:px-0">
        {hasMenu && <a href="#menu" className="chip">Menu</a>}
        {offers.length > 0 && <a href="#offers" className="chip">Offers</a>}
        <a href="#reviews" className="chip">Reviews ({page.writtenReviews})</a>
      </nav>

      <div className="grid gap-14 px-5 pt-8 *:min-w-0 sm:px-0">
        {offers.length > 0 && (
          <section id="offers" aria-labelledby="offers-title" className="scroll-mt-36">
            <h2 id="offers-title" className="mb-4 text-2xl font-semibold">
              Offers
            </h2>
            <ScrollRow label="Offers">
              {offers.map((c) => (
                <li key={c.code} className="w-72 lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]">
                  <CouponCard coupon={c} />
                </li>
              ))}
            </ScrollRow>
          </section>
        )}

        {hasMenu && (
          <section id="menu" aria-labelledby="menu-title" className="scroll-mt-36">
            <h2 id="menu-title" className="mb-4 text-2xl font-semibold">
              Menu
            </h2>
            <Menu dishes={page.dishes} shop={shop} open={card.isOpen} />
          </section>
        )}

        <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-36">
          <h2 id="reviews-title" className="mb-5 text-2xl font-semibold">
            Customer reviews
          </h2>
          <div className="grid gap-x-14 gap-y-8 md:grid-cols-[16rem_1fr] md:max-lg:gap-x-10 lg:grid-cols-[21rem_1fr]">
            <div className="grid content-start gap-6 md:sticky md:top-36 md:self-start short:static">
              <RatingSummary page={page} />
              <RatingDistribution page={page} />
              <Link href={`/review/${page.id}`} className="btn btn-primary">
                Write a Review
              </Link>
              <p className="flex items-start gap-2 text-sm text-muted">
                <Icon name="check" className="mt-0.5 size-4 text-veg" />
                “Verified order” means the reviewer received this order through BiteBee.
              </p>
            </div>
            <div className="min-w-0">
              {page.writtenReviews > 0 && page.reviews.some((r) => r.isSample) && (
                <p className="mb-4 max-w-prose text-muted">
                  {page.sampleReviews > 0
                    ? 'This restaurant is fictional. Reviews marked “Sample review” were written as examples, and its demo rating includes them.'
                    : 'Reviews marked “Sample review” are examples. They aren’t from customers and don’t count towards the rating.'}
                </p>
              )}
              <ReviewList restaurantId={page.id} initial={{ reviews: page.reviews, hasMore: page.hasMoreReviews, total: page.writtenReviews }} />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
