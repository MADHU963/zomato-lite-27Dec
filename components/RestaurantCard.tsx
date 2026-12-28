import Link from 'next/link';
import type { RestaurantCard as Card } from '@/lib/types';
import { rupees } from '@/lib/time';
import { Icon } from './Icon';
import { Photo } from './Photo';
import { StarShape } from './Stars';
import { VegBadge } from './Veg';

export function RestaurantCard({ r }: { r: Card }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-soft transition-shadow duration-200 hover:shadow-lift">
      <div className="relative aspect-[16/9] overflow-hidden">
        <Photo src={r.coverUrl} alt="" sizes="(min-width: 1024px) 380px, 90vw" className={`transition-transform duration-300 group-hover:scale-105 ${r.isOpen ? '' : 'grayscale'}`} />
        {r.offer && <span className="absolute bottom-3 left-3 rounded-lg bg-blue px-2.5 py-1 text-sm font-semibold text-white">{r.offer.title}</span>}
        {!r.isOpen && <span className="absolute top-3 left-3 rounded-lg bg-ink px-2.5 py-1 text-sm font-semibold text-white">Closed now</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-3">
          <img src={r.logoUrl ?? '/brand/bitebee-mascot.svg'} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-xl border border-line object-cover" />
          <div className="min-w-0 flex-1">
            <h3 className="text-lg leading-snug font-semibold">{r.name}</h3>
            <p className="text-[0.9375rem] leading-snug text-muted">{r.cuisine}</p>
          </div>
          {r.averageRating !== null && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-veg px-2 py-1 text-sm font-semibold text-white">
              <StarShape className="size-3.5" />
              {r.averageRating.toFixed(1)}
              <span className="sr-only"> out of 5, {r.totalReviews} reviews</span>
            </span>
          )}
        </div>
        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.9375rem]">
          <div className="flex items-center gap-1">
            <dt>
              <Icon name="clock" className="size-4 text-blue" />
              <span className="sr-only">Delivery time</span>
            </dt>
            <dd>{r.tooFar ? 'Too far to deliver' : `${r.etaMin}–${r.etaMax} min`}</dd>
          </div>
          <div className="flex items-center gap-1">
            <dt>
              <Icon name="pin" className="size-4 text-blue" />
              <span className="sr-only">Distance</span>
            </dt>
            <dd>{r.distanceKm.toLocaleString('en-IN')} km</dd>
          </div>
          {r.priceForTwo && (
            <div>
              <dt className="sr-only">Price range</dt>
              <dd>{rupees(r.priceForTwo)} for two</dd>
            </div>
          )}
        </dl>
        <div className="mt-2 flex min-h-6 flex-wrap items-center gap-2">
          <VegBadge type={r.vegType} />
          {r.isDemo && <span className="rounded-md bg-blue-soft px-2 py-0.5 text-xs font-semibold text-blue">Demo restaurant</span>}
          {r.deliveryFee === 0 && <span className="text-sm font-semibold text-veg">Free delivery</span>}
        </div>
        <div className="mt-auto pt-4">
          {/* The link covers the whole card. */}
          <Link href={`/restaurant/${r.id}`} className="btn btn-sm btn-outline w-full after:absolute after:inset-0 after:rounded-2xl" aria-label={`View menu: ${r.name}`}>
            View Menu
          </Link>
        </div>
      </div>
    </article>
  );
}
