'use client';

import Link from 'next/link';
import { placeName } from '@/lib/places';
import type { getRestaurantPage } from '@/lib/restaurants';
import { statusText } from '@/lib/status-text';
import { rupees } from '@/lib/time';
import type { Coupon, Place, RestaurantCard } from '@/lib/types';
import { CouponCard } from './CouponCard';
import { FavouriteButton } from './FavouriteButton';
import { Icon } from './Icon';
import { ChangeLocation } from './Location';
import { Menu } from './Menu';
import { Photo } from './Photo';
import { RatingDistribution, RatingSummary } from './RatingSummary';
import { ReviewList } from './ReviewList';
import { ScrollRow } from './ScrollRow';
import { StarShape } from './Stars';
import { Unavailable, type Nearby } from './Unavailable';
import { VegBadge } from './Veg';

/** A client component for the reasons given in HomeView. */
export function RestaurantView({ page, card, outside, offers, servedIn, nearby, saved, signedIn }: {
  page: NonNullable<Awaited<ReturnType<typeof getRestaurantPage>>>;
  /** Null for a restaurant that takes reviews but isn't set up for ordering. */
  card: RestaurantCard | null;
  /** The chosen location, when this restaurant doesn't deliver to it. */
  outside: Place | null;
  offers: Coupon[];
  servedIn: string[];
  nearby: Nearby[];
  saved: boolean;
  signedIn: boolean;
}) {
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
                {card && `, ${card.cityName}`}
              </p>
              {card && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <VegBadge type={card.vegType} />
                  {card.isDemo && <span className="rounded-md bg-blue-soft px-2 py-0.5 text-xs font-semibold text-blue">Demo restaurant (fictional)</span>}
                </div>
              )}
            </div>
            {card && <FavouriteButton restaurantId={page.id} name={page.name} initial={saved} signedIn={signedIn} />}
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
                <dd className="font-semibold">{outside ? 'Not to your area' : `About ${card.etaMin}–${card.etaMax} min`}</dd>
                <dd className="text-[0.9375rem]">
                  {card.distanceKm !== null && `About ${card.distanceKm.toLocaleString('en-IN')} km • `}
                  {card.deliveryFee ? `${rupees(card.deliveryFee)} fee` : 'Free'}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Availability</dt>
                <dd className={`font-semibold ${card.isOpen ? 'text-veg' : 'text-error'}`}>{statusText(card)}</dd>
                <dd className="text-[0.9375rem]">Hours: {card.hours}</dd>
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

      {outside && (
        <>
          <div className="mx-3 mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-blue-soft px-5 py-4 sm:mx-6">
            <p className="flex-1 basis-72">
              {page.name} does not currently deliver to {placeName(outside)}. You can read the menu and reviews, but not order.
            </p>
            <Link href="/explore" className="btn btn-sm btn-primary">
              Explore nearby restaurants
            </Link>
            <ChangeLocation className="btn btn-sm btn-outline" />
          </div>
          <Unavailable key={outside.localityId} restaurant={card!} place={outside} servedIn={servedIn} nearby={nearby} />
        </>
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
            <Menu dishes={page.dishes} shop={shop} open={card.isOpen} closedLabel={outside ? 'Not in your area' : card.status === 'closed' ? 'Closed' : 'Unavailable'} />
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
