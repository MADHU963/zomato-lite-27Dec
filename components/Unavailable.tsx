'use client';

import Link from 'next/link';
import { useState } from 'react';
import { placeName } from '@/lib/places';
import type { Place } from '@/lib/types';
import { ChangeLocation } from './Location';
import { Dialog } from './Dialog';
import { Icon } from './Icon';

export interface Nearby {
  id: number;
  name: string;
  cuisine: string;
  distanceKm: number | null;
  etaMin: number;
  etaMax: number;
}

/** Opens by itself when a restaurant exists but doesn't deliver to the chosen location. Render with a key that changes with the place. */
export function Unavailable({ restaurant, place, servedIn, nearby }: { restaurant: { name: string; cityName: string }; place: Place; servedIn: string[]; nearby: Nearby[] }) {
  const [open, setOpen] = useState(true);
  const areas = servedIn.length > 6 ? `${servedIn.slice(0, 6).join(', ')} and ${servedIn.length - 6} more areas` : servedIn.join(', ');
  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      title="Restaurant unavailable in your location"
      footer={
        <div className="flex flex-wrap gap-3">
          <Link href="/explore" className="btn btn-sm btn-primary flex-1 whitespace-nowrap" onClick={() => setOpen(false)}>
            Explore Nearby Restaurants
          </Link>
          <ChangeLocation className="btn btn-sm btn-outline flex-1 whitespace-nowrap" />
        </div>
      }
    >
      <div className="flex items-start gap-4">
        <img src="/brand/bitebee-mascot.svg" alt="" width={72} height={82} className="shrink-0" />
        <div>
          <p className="text-lg leading-snug">
            We’re sorry! <strong>{restaurant.name}</strong> does not currently deliver to <strong>{placeName(place)}</strong>.
          </p>
          <p className="mt-2 text-muted">Don’t worry! We have other delicious restaurants available near you.</p>
        </div>
      </div>
      <dl className="mt-4 grid gap-3 rounded-2xl bg-blue-soft px-4 py-3">
        <div>
          <dt className="text-sm text-muted">Your location</dt>
          <dd className="font-semibold">{placeName(place)}</dd>
        </div>
        {areas && (
          <div>
            <dt className="text-sm text-muted">Where it delivers</dt>
            <dd className="font-semibold">
              {areas} in {restaurant.cityName}
            </dd>
          </div>
        )}
      </dl>
      {nearby.length > 0 && (
        <>
          <h3 className="mt-5 text-lg font-semibold">Near you instead</h3>
          <ul>
            {nearby.map((r) => (
              <li key={r.id} className="border-b border-line last:border-0">
                <Link href={`/restaurant/${r.id}`} className="flex min-h-14 items-center gap-3 py-2 hover:text-brand">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{r.name}</span>
                    <span className="block text-sm text-muted">
                      {r.cuisine} • {r.distanceKm?.toLocaleString('en-IN')} km • {r.etaMin}–{r.etaMax} min
                    </span>
                  </span>
                  <Icon name="right" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
}
