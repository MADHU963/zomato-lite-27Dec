import type { Metadata } from 'next';
import Link from 'next/link';
import { Categories } from '@/components/Categories';
import { DishTile } from '@/components/DishTile';
import { Icon } from '@/components/Icon';
import { RestaurantCard } from '@/components/RestaurantCard';
import { SearchBox } from '@/components/SearchBox';
import { VegSwitch } from '@/components/VegSwitch';
import { SortSelect } from '@/components/SortSelect';
import { getCatalog, parseFilters, search, SORTS } from '@/lib/catalog';
import { getPlace } from '@/lib/place';

export const metadata: Metadata = { title: 'Explore restaurants and dishes' };
export const dynamic = 'force-dynamic';

type Params = Record<string, string | string[] | undefined>;
const DISHES_SHOWN = 12;

export default async function Explore({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const place = await getPlace();
  const catalog = await getCatalog(place);
  const f = parseFilters(params);
  const { restaurants, dishes } = search(catalog, f);
  const category = catalog.categories.find((c) => c.slug === f.category);

  /** The current address with one filter switched on or off. */
  const toggle = (key: string, value: string, on: boolean) => {
    const next = new URLSearchParams(Object.entries(params).flatMap(([k, v]) => (typeof v === 'string' && v ? [[k, v]] : [])));
    if (on) next.delete(key);
    else next.set(key, value);
    if (key === 'pureVeg' && next.get('category') === 'pure-veg') next.delete('category');
    if (key !== 'all') next.delete('all');
    return `/explore?${next}`;
  };
  const chips: [string, string, string, boolean][] = [
    ['Pure Veg', 'pureVeg', '1', f.pureVeg],
    ['Non-veg food', 'diet', 'nonveg', f.diet === 'nonveg'],
    ['Vegan', 'diet', 'vegan', f.diet === 'vegan'],
    ['Rated 4.0+', 'rated', '1', f.rated],
    ['Open now', 'open', '1', f.open],
    ['Under 30 min', 'fast', '1', f.fast],
    ['Free delivery', 'freeDelivery', '1', f.freeDelivery],
    ['Offers', 'offers', '1', f.offers],
  ];
  const anyFilter = Boolean(f.q || f.category || f.diet || chips.some(([, , , on]) => on));
  const showDishes = Boolean(f.q || f.category || f.diet) && dishes.length > 0;
  const listed = params.all === '1' ? dishes : dishes.slice(0, DISHES_SHOWN);
  const title = f.q ? `Results for “${f.q}”` : (category?.name ?? (f.pureVeg ? 'Pure vegetarian restaurants' : 'Explore'));

  return (
    <main className="mx-auto max-w-7xl px-5 pt-6 *:min-w-0 sm:px-8 sm:pt-8">
      <div className="md:flex md:items-end md:justify-between md:gap-8">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold break-words sm:text-4xl">{title}</h1>
          <p className="mt-1 text-lg text-muted" role="status">
            {restaurants.length} {restaurants.length === 1 ? 'restaurant' : 'restaurants'}
            {showDishes && ` and ${dishes.length} ${dishes.length === 1 ? 'dish' : 'dishes'}`} near {place.label}
          </p>
        </div>
        <div className="mt-4 flex shrink-0 gap-3">
          <SearchBox query={f.q} className="min-w-0 flex-1 md:hidden" />
          <VegSwitch on={f.diet === 'veg'} href={toggle('diet', 'veg', f.diet === 'veg')} />
        </div>
      </div>
      <div className="mt-6">
        <Categories categories={catalog.categories} active={f.pureVeg && !f.category ? 'pure-veg' : f.category} />
      </div>
      <div className="shelf mt-2 gap-2 pb-4 md:flex-wrap" role="group" aria-label="Filters">
        {chips.map(([label, key, value, on]) => (
          <Link key={label} href={toggle(key, value, on)} scroll={false} aria-current={on ? 'true' : undefined} className={`chip ${on ? 'chip-on' : ''}`}>
            {on && <Icon name="check" className="size-4" />}
            {label}
          </Link>
        ))}
      </div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <SortSelect options={SORTS} value={f.sort} />
        {anyFilter && (
          <Link href="/explore" className="link flex min-h-11 items-center">
            Clear all filters
          </Link>
        )}
      </div>

      {restaurants.length === 0 && dishes.length === 0 && (
        <div className="panel mx-auto max-w-xl py-10 text-center">
          <img src="/brand/bitebee-mascot.svg" alt="" width={96} height={96} className="mx-auto" />
          <h2 className="mt-4 text-2xl font-semibold">Nothing matches that yet</h2>
          <p className="mt-2 mb-6 text-lg text-muted">Try a dish like biryani or dosa, or remove a filter.</p>
          <Link href="/explore" className="btn btn-primary">
            Show everything
          </Link>
        </div>
      )}
      {restaurants.length > 0 && (
        <section aria-label="Restaurants">
          <h2 className="mb-4 text-2xl font-semibold">Restaurants</h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => (
              <li key={r.id}>
                <RestaurantCard r={r} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {showDishes && (
        <section aria-label="Dishes" className="mt-12">
          <h2 className="mb-4 text-2xl font-semibold">Dishes</h2>
          <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {listed.map((d) => (
              <li key={d.id}>
                <DishTile dish={d} shop={{ id: d.restaurantId, name: d.restaurantName }} open={d.restaurantOpen} showShop row />
              </li>
            ))}
          </ul>
          {listed.length < dishes.length && (
            <Link href={toggle('all', '1', false)} scroll={false} className="btn btn-outline mt-6 w-full">
              Show all {dishes.length} dishes
            </Link>
          )}
        </section>
      )}
    </main>
  );
}
