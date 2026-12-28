'use client';

import { useRef } from 'react';
import { ASPECTS, type Aspect, type Dish } from '@/lib/types';
import { PHOTO_TYPES } from '@/lib/validation';
import { Photo } from './Photo';
import { StarInput } from './StarInput';

export type PhotoState =
  | { status: 'uploading'; preview: string; percent: number }
  | { status: 'done'; preview: string; ref: string }
  | { status: 'error'; preview: string; message: string; retryable: boolean };

const ASPECT_LABELS: Record<Aspect, string> = { taste: 'Taste', freshness: 'Freshness', portion: 'Portion size', packaging: 'Packaging' };

interface Props {
  dish: Dish;
  rating: number | null;
  /** Rate these four instead of the dish as a whole. */
  aspects?: Partial<Record<Aspect, number>>;
  onAspect: (aspect: Aspect, value: number | null) => void;
  photo: PhotoState | undefined;
  onRate: (rating: number | null) => void;
  onAddPhoto: (file: File) => void;
  onRetry: () => void;
  onRemovePhoto: () => void;
}

export function DishCard({ dish, rating, aspects, onAspect, photo, onRate, onAddPhoto, onRetry, onRemovePhoto }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const link = 'min-h-11 text-left rounded-lg font-semibold text-brand underline-offset-4 hover:underline';
  return (
    <li className="rounded-2xl border border-line bg-card p-4">
      <div className="grid grid-cols-[5.5rem_1fr] items-start gap-4 sm:grid-cols-[8rem_1fr]">
        <div className="relative aspect-square overflow-hidden rounded-xl sm:aspect-[4/3]">
          <Photo src={dish.imageUrl} alt="" note={dish.imageNote} compact sizes="128px" />
        </div>
        <div className="min-w-0">
          {aspects ? (
            <h2 className="text-lg font-semibold">{dish.name}</h2>
          ) : (
            <StarInput name={`dish-${dish.id}`} legend={dish.name} legendClassName="font-display text-lg font-semibold" value={rating} onChange={onRate} size="small" clearable />
          )}
          <input
            ref={picker}
            type="file"
            accept={PHOTO_TYPES.join(',')}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
            data-dish={dish.id}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) onAddPhoto(file);
            }}
          />
          {!photo && (
            <button type="button" className={link} onClick={() => picker.current?.click()}>
              Add photo<span className="sr-only"> of {dish.name}</span>{' '}
              <span className="font-normal text-muted">(optional)</span>
            </button>
          )}
        </div>
      </div>

      {aspects && (
        <div className="mt-4 grid gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
          {ASPECTS.map((aspect) => (
            <StarInput
              key={aspect}
              name={`dish-${dish.id}-${aspect}`}
              legend={ASPECT_LABELS[aspect]}
              legendClassName="font-medium"
              value={aspects[aspect] ?? null}
              onChange={(value) => onAspect(aspect, value)}
              size="small"
              hideLabel
            />
          ))}
        </div>
      )}

      {photo && (
        <div className="mt-4 flex items-center gap-4 border-t border-line pt-4">
          {/* A local or just-uploaded preview, so next/image has nothing to add. */}
          {(photo.status !== 'error' || photo.retryable) && (
            <img src={photo.preview} alt={`Your photo of ${dish.name}`} className="size-16 shrink-0 rounded-lg bg-sand object-cover" />
          )}
          <div className="min-w-0 flex-1" aria-live="polite">
            {photo.status === 'uploading' && (
              <>
                <p className="text-sm">Uploading your photo…</p>
                <progress
                  value={photo.percent}
                  max={100}
                  aria-label={`Uploading photo of ${dish.name}`}
                  className="mt-1 h-2 w-full accent-brand"
                />
              </>
            )}
            {photo.status === 'done' && <p className="text-sm">Photo added</p>}
            {photo.status === 'error' && (
              <p className="text-sm text-error">
                {photo.message} <span className="text-ink">You can carry on without it.</span>
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end sm:flex-row sm:gap-4">
            {photo.status === 'error' && (
              <button type="button" className={link} onClick={photo.retryable ? onRetry : () => picker.current?.click()}>
                {photo.retryable ? 'Retry' : 'Choose another'}
              </button>
            )}
            <button type="button" className={link} onClick={onRemovePhoto} aria-label={`Remove photo of ${dish.name}`}>
              Remove
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
