'use client';

import { placeName } from '@/lib/places';
import type { Coupon, Place } from '@/lib/types';
import { CouponCard } from './CouponCard';
import { ChangeLocation } from './Location';

/** A client component for the reasons given in HomeView. */
export function OffersView({ place, coupons }: { place: Place; coupons: Coupon[] }) {
  const ended = (c: Coupon) => new Date(c.expiresAt) <= new Date();
  const live = coupons.filter((c) => !ended(c));
  const groups: [string, Coupon[]][] = [
    ['Your first order', live.filter((c) => c.firstOrderOnly)],
    [`Only in ${place.city}`, live.filter((c) => c.cityId && !c.restaurantId && !c.firstOrderOnly)],
    ['Every city and restaurant', live.filter((c) => !c.firstOrderOnly && !c.restaurantId && !c.cityId)],
    ['Restaurants that deliver to you', live.filter((c) => c.restaurantId)],
    ['Recently ended', coupons.filter(ended)],
  ];
  return (
    <main className="mx-auto max-w-7xl px-5 pt-6 sm:px-8 sm:pt-8">
      <h1 className="text-3xl font-semibold sm:text-4xl">Offers</h1>
      <p className="mt-1 max-w-prose text-lg text-muted">Apply a coupon here or in your cart. One coupon can be used per order, and your cart checks it before you pay. The offers are samples.</p>
      <p className="flex flex-wrap items-center gap-x-2">
        Showing offers for <strong>{placeName(place)}</strong> <ChangeLocation className="link min-h-11">Change</ChangeLocation>
      </p>
      <div className="mt-8 grid gap-10">
        {groups
          .filter(([, list]) => list.length)
          .map(([title, list]) => (
            <section key={title} aria-label={title}>
              <h2 className="mb-4 text-2xl font-semibold">{title}</h2>
              <ul className="grid gap-5 *:scroll-mt-24 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((c) => (
                  <li key={c.code}>
                    <CouponCard coupon={c} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </main>
  );
}
