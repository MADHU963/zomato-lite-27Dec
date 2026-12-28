'use client';

import Link from 'next/link';
import { placeName } from '@/lib/places';
import type { DishHit, Place, RestaurantCard as Card, User } from '@/lib/types';
import { Categories } from './Categories';
import { CityArt } from './CityArt';
import { DishTile } from './DishTile';
import { ChangeLocation } from './Location';
import { Promos } from './Promos';
import { RestaurantCard } from './RestaurantCard';
import { SearchBox } from './SearchBox';
import { Shelf } from './Shelf';
import { VegSwitch } from './VegSwitch';
import { VerifyNudge } from './VerifyNudge';

/**
 * A client component so each restaurant is sent once, although several rows show it.
 * It also keeps large server-rendered lists out of plain elements, which React can't hydrate while they are still arriving.
 */
export function HomeView({ user, place, hello, city, anyOpen, restaurants, mostOrdered, categories, offer }: {
  user: User | null;
  place: Place;
  hello: string;
  city: { slug: string; cravings: string[] };
  anyOpen: boolean;
  restaurants: Card[];
  mostOrdered: (DishHit & { restaurantOpen: boolean })[];
  categories: { slug: string; name: string; imageUrl: string }[];
  offer: { code: string; title: string } | null;
}) {
  const top = (list: Card[], by: (a: Card, b: Card) => number) => [...list].sort(by).slice(0, 8);
  const cards = (list: Card[]) => list.map((r) => <RestaurantCard key={r.id} r={r} />);
  const near = (a: Card, b: Card) => a.distanceKm! - b.distanceKm!;

  return (
    <main className="bg-gradient-to-b from-sand to-paper to-[42rem]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 pt-6 *:min-w-0 sm:px-8 sm:pt-8">
        <div className="md:flex md:items-end md:justify-between md:gap-8">
          <div>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">
              {user ? `${hello.slice(0, -1)}, ${user.name.split(' ')[0]}${hello.slice(-1)}` : hello} <span className="text-brand">What are you craving today?</span>
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-muted sm:text-lg">
              Selected location: <strong className="text-ink">{placeName(place)}</strong>
              <ChangeLocation className="link min-h-11">Change</ChangeLocation>
            </p>
          </div>
          <div className="mt-4 flex gap-3">
            <SearchBox className="min-w-0 flex-1 md:hidden" />
            <VegSwitch on={false} href="/explore?diet=veg" />
          </div>
        </div>
        {user && <VerifyNudge user={user} />}
        <Promos city={place.city} offer={offer} />
        <section aria-labelledby="categories">
          <h2 id="categories" className="marked mb-3 text-2xl font-semibold">
            What’s on your mind?
          </h2>
          <Categories categories={categories} />
        </section>
        <section aria-labelledby="cravings" className="flex flex-col gap-3 rounded-2xl bg-blue-soft p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6">
          <div className="flex items-center gap-3">
            <CityArt slug={city.slug} className="h-12 w-20 shrink-0" />
            <h2 id="cravings" className="text-xl font-semibold">
              {place.city} favourites
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {city.cravings.map((dish) => (
              <Link key={dish} href={`/explore?q=${encodeURIComponent(dish)}`} className="chip">
                {dish}
              </Link>
            ))}
          </div>
        </section>
        {!anyOpen && <p className="rounded-2xl bg-bee/40 px-5 py-4">Every restaurant near you is closed right now. You can still look through the menus.</p>}
        <Shelf title="Restaurants near you" note={`Estimated distances from ${placeName(place)}`} href="/explore?sort=nearest" width="shelf-card">{cards(top(restaurants, near))}</Shelf>
        <Shelf title="Most ordered dishes" href="/explore?sort=popular" width="shelf-dish">
          {mostOrdered.map((d) => (
            <DishTile key={d.id} dish={d} shop={{ id: d.restaurantId, name: d.restaurantName }} open={d.restaurantOpen} showShop />
          ))}
        </Shelf>
        <Shelf title="Popular restaurants" href="/explore?sort=popular" width="shelf-card">{cards(top(restaurants, (a, b) => b.orders - a.orders || b.totalReviews - a.totalReviews || near(a, b)))}</Shelf>
        <Shelf title="Highest-rated restaurants" href="/explore?sort=rating" width="shelf-card">{cards(top(restaurants, (a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0)))}</Shelf>
        <Shelf title="Pure vegetarian" note="Kitchens that serve only vegetarian food" href="/explore?pureVeg=1" width="shelf-card">{cards(top(restaurants.filter((r) => r.vegType === 'pure_veg'), near))}</Shelf>
        <Shelf title="Best offers near you" href="/explore?offers=1" width="shelf-card">{cards(top(restaurants.filter((r) => r.offer), near))}</Shelf>
        <Shelf title="Fast delivery" note="With you in about 30 minutes or less" href="/explore?fast=1" width="shelf-card">{cards(top(restaurants.filter((r) => r.etaMax <= 30), (a, b) => a.etaMin - b.etaMin))}</Shelf>
        <Shelf title="Newly added restaurants" href="/explore?sort=newest" width="shelf-card">{cards(top(restaurants, (a, b) => b.joinedOn.localeCompare(a.joinedOn)))}</Shelf>
      </div>
    </main>
  );
}
