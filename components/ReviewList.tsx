'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ReviewSort } from '@/lib/restaurants';
import type { Review } from '@/lib/types';
import { dateOnly } from '@/lib/time';
import { Icon } from './Icon';
import { PhotoButton } from './PhotoButton';
import { Stars, StarShape } from './Stars';

const SORTS: [ReviewSort, string][] = [
  ['newest', 'Newest first'],
  ['oldest', 'Oldest first'],
  ['highest', 'Highest rated'],
  ['lowest', 'Lowest rated'],
];

/** A sample shows its label instead of a date, so an example is never mistaken for a customer's review. */
function ReviewCard({ review }: { review: Review }) {
  return (
    <li className="border-t border-line py-7">
      <article>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="min-w-0 text-lg font-semibold break-words">{review.customerName}</h3>
          {review.isSample ? (
            <span className="rounded-md bg-blue-soft px-2 py-0.5 text-sm font-medium text-blue">Sample review</span>
          ) : (
            <time dateTime={review.createdAt} className="text-sm text-muted">
              {dateOnly.format(new Date(review.createdAt))}
            </time>
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Stars value={review.overallRating} />
          {review.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-md bg-veg-soft px-2 py-0.5 text-sm font-semibold text-veg">
              <Icon name="check" className="size-4" /> Verified order
            </span>
          )}
        </div>
        {review.comment && <p className="mt-3 max-w-prose text-lg leading-relaxed break-words whitespace-pre-line">{review.comment}</p>}
        {review.dishRatings.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5" aria-label="Dish ratings">
            {review.dishRatings.map((dish) => (
              <li key={dish.dishId} className="flex items-center gap-1.5">
                <span className="text-muted">{dish.dishName}</span>
                <StarShape className="size-4 text-star" />
                <span className="font-semibold">
                  {dish.rating}
                  <span className="sr-only"> out of 5</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {review.photos.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-3" aria-label="Photos">
            {review.photos.map((photo) => (
              <li key={photo.id}>
                <PhotoButton url={photo.url} dishName={photo.dishName} reviewer={review.customerName} />
              </li>
            ))}
          </ul>
        )}
      </article>
    </li>
  );
}

interface Page {
  reviews: Review[];
  hasMore: boolean;
  total: number;
}
const NONE = { sort: 'newest' as ReviewSort, stars: '', photos: false, verified: false, comments: false };

export function ReviewList({ restaurantId, initial }: { restaurantId: number; initial: Page }) {
  const id = useId();
  const [view, setView] = useState(NONE);
  const [list, setList] = useState({ ...initial, page: 1 });
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const turn = useRef(0);

  // Start again whenever the server sends a fresh first page.
  useEffect(() => {
    turn.current++;
    setView(NONE);
    setList({ ...initial, page: 1 });
    setState('idle');
  }, [initial]);

  async function load(next: typeof NONE, page: number) {
    const mine = ++turn.current;
    setView(next);
    setState('loading');
    const query = new URLSearchParams({ page: String(page), sort: next.sort });
    if (next.stars) query.set('stars', next.stars);
    for (const key of ['photos', 'verified', 'comments'] as const) if (next[key]) query.set(key, '1');
    try {
      const response = await fetch(`/api/restaurants/${restaurantId}/reviews?${query}`);
      if (!response.ok) throw new Error();
      const result: Page = await response.json();
      if (mine !== turn.current) return;
      setList((current) => {
        if (page === 1) return { ...result, page };
        // A review posted meanwhile shifts the pages by one, so skip any already shown.
        const shown = new Set(current.reviews.map((r) => r.id));
        return { reviews: [...current.reviews, ...result.reviews.filter((r) => !shown.has(r.id))], hasMore: result.hasMore, total: result.total || current.total, page };
      });
      setState('idle');
    } catch {
      if (mine === turn.current) setState('error');
    }
  }

  const filtered = Boolean(view.stars || view.photos || view.verified || view.comments);
  const toggles = [
    ['verified', 'Verified orders'],
    ['photos', 'With photos'],
    ['comments', 'With comments'],
  ] as const;

  return (
    <>
      <div className="mb-2 grid gap-4 rounded-2xl bg-blue-soft p-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${id}-sort`} className="mb-1 block text-sm font-medium">
              Sort by
            </label>
            <select id={`${id}-sort`} className="field px-3 py-2.5 text-base" value={view.sort} onChange={(e) => load({ ...view, sort: e.target.value as ReviewSort }, 1)}>
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-stars`} className="mb-1 block text-sm font-medium">
              Star rating
            </label>
            <select id={`${id}-stars`} className="field px-3 py-2.5 text-base" value={view.stars} onChange={(e) => load({ ...view, stars: e.target.value }, 1)}>
              <option value="">All ratings</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'star' : 'stars'}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter reviews">
          {toggles.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={view[key]} className={`chip ${view[key] ? 'chip-on' : ''}`} onClick={() => load({ ...view, [key]: !view[key] }, 1)}>
              {view[key] && <Icon name="check" className="size-4" />}
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="flex min-h-11 items-center justify-between gap-4 text-muted" role="status">
        {state === 'loading' ? 'Loading reviews…' : `${list.total} ${list.total === 1 ? 'review' : 'reviews'}${filtered ? ' found' : ''}`}
        {filtered && (
          <button type="button" className="link min-h-11" onClick={() => load({ ...NONE, sort: view.sort }, 1)}>
            Clear filters
          </button>
        )}
      </p>
      {list.reviews.length === 0 && state === 'idle' && (
        <p className="border-t border-line py-7 text-lg">{filtered ? 'No reviews match those filters yet.' : 'Nobody has written a review yet. Yours will be the first.'}</p>
      )}
      <ul className={`transition-opacity duration-150 ${state === 'loading' ? 'opacity-50' : ''}`}>
        {list.reviews.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </ul>
      {state === 'error' && (
        <p role="alert" className="mb-3 text-error">
          Those reviews didn’t load.{' '}
          <button type="button" className="link min-h-11" onClick={() => load(view, 1)}>
            Try again
          </button>
        </p>
      )}
      {list.hasMore && (
        <button type="button" onClick={() => load(view, list.page + 1)} disabled={state === 'loading'} className="btn btn-outline w-full">
          {state === 'loading' ? 'Loading…' : 'Show more reviews'}
        </button>
      )}
    </>
  );
}
