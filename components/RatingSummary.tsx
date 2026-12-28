import type { RestaurantPage, Stars as StarCount } from '@/lib/types';
import { Stars } from './Stars';

const LEVELS: StarCount[] = [5, 4, 3, 2, 1];

export function RatingSummary({ page }: { page: RestaurantPage }) {
  const { averageRating, totalReviews, ratingDistribution } = page;
  if (averageRating === null) {
    return (
      <div>
        <p className="font-display text-3xl font-semibold">No ratings yet</p>
        <p className="mt-2 text-muted">Eaten here? Yours will be the first review.</p>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-5">
      <p className="font-display text-7xl leading-none font-semibold tracking-tight">
        {averageRating.toFixed(1)}
        <span className="text-xl font-semibold tracking-normal text-muted">/5</span>
      </p>
      <div>
        <Stars value={averageRating} size="size-6" />
        <p className="mt-1 text-muted">
          {totalReviews.toLocaleString('en-IN')} {totalReviews === 1 ? 'review' : 'reviews'}
        </p>
      </div>
    </div>
  );
}

export function RatingDistribution({ page }: { page: RestaurantPage }) {
  if (!page.totalReviews) return null;
  return (
    <ul className="grid gap-2" aria-label="Reviews by star rating">
      {LEVELS.map((stars) => {
        const count = page.ratingDistribution[stars];
        return (
          <li
            key={stars}
            className="grid grid-cols-[3.25rem_1fr_2.5rem] items-center gap-3 text-sm"
            aria-label={`${stars} star: ${count} ${count === 1 ? 'review' : 'reviews'}`}
          >
            <span className="text-muted">{stars} star</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-star-empty/60">
              <span className="block h-full rounded-full bg-star" style={{ width: `${(count / page.totalReviews) * 100}%` }} />
            </span>
            <span className="text-right font-medium tabular-nums">{count}</span>
          </li>
        );
      })}
    </ul>
  );
}
