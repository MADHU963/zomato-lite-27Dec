'use client';

import { useState } from 'react';
import { matches } from '@/lib/match';
import type { Dish } from '@/lib/types';
import { DishTile } from './DishTile';
import { Icon } from './Icon';

const DIETS = [
  ['veg', 'Veg only'],
  ['nonveg', 'Non-veg'],
  ['vegan', 'Vegan'],
] as const;
type Diet = (typeof DIETS)[number][0];

export function Menu({ dishes, shop, open, closedLabel }: { dishes: Dish[]; shop: { id: number; name: string }; open: boolean; closedLabel?: string }) {
  const [diet, setDiet] = useState<Diet | null>(null);
  const [query, setQuery] = useState('');
  const fits: Record<Diet, (d: Dish) => boolean> = { veg: (d) => d.isVeg === true, nonveg: (d) => d.isVeg === false, vegan: (d) => d.isVegan };
  const shown = dishes.filter((d) => (!diet || fits[diet](d)) && (!query.trim() || matches(query, d.name, d.description)));

  const sections: [string, Dish[]][] = [
    // Shortcuts to the best of the menu, only while browsing all of it.
    ...(query.trim() || dishes.length < 6 ? [] : ([['Recommended', shown.filter((d) => d.isRecommended)], ['Bestsellers', shown.filter((d) => d.isBestseller)]] as [string, Dish[]][])),
    ...[...new Set(shown.map((d) => d.section ?? 'Menu'))].map((name): [string, Dish[]] => [name, shown.filter((d) => (d.section ?? 'Menu') === name)]),
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        <div className="relative w-full sm:w-64">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={`Search the ${shop.name} menu`} placeholder="Search this menu" className="min-h-11 w-full rounded-full border border-field bg-card pr-4 pl-11 placeholder:text-muted" />
        </div>
        {DIETS.filter(([key]) => dishes.some(fits[key])).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={diet === key} className={`chip ${diet === key ? 'chip-on' : ''}`} onClick={() => setDiet(diet === key ? null : key)}>
            {diet === key && <Icon name="check" className="size-4" />}
            {label}
          </button>
        ))}
      </div>
      {shown.length === 0 && (
        <p className="panel text-lg">
          Nothing on this menu matches.{' '}
          <button
            type="button"
            className="link min-h-11"
            onClick={() => {
              setQuery('');
              setDiet(null);
            }}
          >
            Show the whole menu
          </button>
        </p>
      )}
      <div className="grid gap-10">
        {sections
          .filter(([, list]) => list.length)
          .map(([name, list]) => (
            <section key={name} aria-label={name}>
              <h3 className="mb-4 text-xl font-semibold">
                {name} <span className="font-sans text-base font-normal text-muted">{list.length}</span>
              </h3>
              <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {list.map((dish) => (
                  <li key={dish.id}>
                    <DishTile dish={dish} shop={shop} open={open} closedLabel={closedLabel} row />
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  );
}
