'use client';

import { useEffect, useState } from 'react';
import type { Review } from '@/lib/types';
import { PhotoButton } from './PhotoButton';
import { Stars, StarShape } from './Stars';

const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

/** `sample` replaces the date with a label, so an example is never mistaken for a customer's review. */
export function ReviewCard({ review, sample }: { review: Review; sample?: boolean }) {
  return (
    <li className="border-t border-line py-7">
      <article>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="min-w-0 text-lg font-semibold break-words">{review.customerName}</h3>
          {sample ? (
            <span className="rounded-md bg-sand px-2 py-0.5 text-sm font-medium text-muted">Sample review</span>
          ) : (
            <time dateTime={review.createdAt} className="text-sm text-muted">
              {date.format(new Date(review.createdAt))}
            </time>
          )}
        </div>
        <div className="mt-1.5">
          <Stars value={review.overallRating} />
        </div>
        {review.comment && (
          <p className="mt-3 max-w-prose text-lg leading-relaxed break-words whitespace-pre-line">{review.comment}</p>
        )}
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

export function ReviewList({ restaurantId, initial, total }: { restaurantId: number; initial: Review[]; total: number }) {
  const [older, setOlder] = useState<Review[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(total > initial.length);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

  // Start again from the first page whenever the server sends a fresh one.
  useEffect(() => {
    setOlder([]);
    setPage(1);
    setMore(total > initial.length);
  }, [initial, total]);

  async function loadOlder() {
    setState('loading');
    try {
      const response = await fetch(`/api/restaurants/${restaurantId}/reviews?page=${page + 1}`);
      if (!response.ok) throw new Error();
      const next: { reviews: Review[]; hasMore: boolean } = await response.json();
      // A review posted meanwhile shifts the pages by one, so skip any already shown.
      const shown = new Set([...initial, ...older].map((r) => r.id));
      setOlder([...older, ...next.reviews.filter((r) => !shown.has(r.id))]);
      setPage(page + 1);
      setMore(next.hasMore);
      setState('idle');
    } catch {
      setState('error');
    }
  }

  return (
    <>
      <ul>
        {[...initial, ...older].map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </ul>
      {state === 'error' && (
        <p role="alert" className="mb-3 text-error">
          Older reviews didn’t load. Try again.
        </p>
      )}
      {more && (
        <button
          type="button"
          onClick={loadOlder}
          disabled={state === 'loading'}
          className="btn w-full border border-field text-plum hover:bg-plum-soft"
        >
          {state === 'loading' ? 'Loading…' : 'Show older reviews'}
        </button>
      )}
    </>
  );
}
