'use client';

import { useState } from 'react';
import { RATING_LABELS } from '@/lib/validation';
import { StarShape } from './Stars';

interface Props {
  /** Unique radio group name. */
  name: string;
  legend: string;
  legendClassName?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  size?: 'large' | 'small';
  /** Adds a way back to "not rated". */
  clearable?: boolean;
  hideLabel?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/** Radio buttons underneath, so arrow keys and screen readers work as usual. */
export function StarInput({ name, legend, legendClassName, value, onChange, size = 'large', clearable, hideLabel, invalid, describedBy }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  const box = size === 'large' ? 'h-14 max-w-14' : 'h-11 max-w-11';
  const star = size === 'large' ? 'max-w-11' : 'max-w-8';
  return (
    <fieldset className="min-w-0" aria-describedby={describedBy} aria-invalid={invalid || undefined}>
      <legend className={legendClassName}>{legend}</legend>
      <div className="flex flex-wrap items-center gap-x-3">
        <div className={`-ml-1.5 flex ${size === 'large' ? 'w-70' : 'w-55'} max-w-[calc(100%+0.375rem)]`} onPointerLeave={() => setHover(null)}>
          {RATING_LABELS.map((label, i) => {
            const n = i + 1;
            return (
              <label
                key={n}
                className={`star relative grid min-w-0 flex-1 cursor-pointer place-items-center rounded-lg ${box}`}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(n)}
              >
                <input
                  type="radio"
                  name={name}
                  value={n}
                  checked={value === n}
                  onChange={() => onChange(n)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label={`${n} ${n === 1 ? 'star' : 'stars'}, ${label}`}
                />
                <StarShape
                  className={`${star} pointer-events-none w-full stroke-star stroke-[1.5] transition-colors duration-100 ${n <= shown ? 'text-star' : 'text-transparent'}`}
                />
              </label>
            );
          })}
        </div>
        {value !== null && !hideLabel && (
          <span className={size === 'large' ? 'text-lg font-semibold' : 'text-sm font-semibold'} aria-hidden="true">
            {RATING_LABELS[value - 1]}
          </span>
        )}
        {clearable && value !== null && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`Clear rating: ${legend}`}
            className="min-h-11 rounded-lg px-2 text-sm font-medium text-brand underline underline-offset-4"
          >
            Clear
          </button>
        )}
      </div>
    </fieldset>
  );
}
