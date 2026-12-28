'use client';

import Image from 'next/image';
import { useState } from 'react';

interface Props {
  src: string | null;
  alt: string;
  sizes: string;
  note?: string | null;
  /** For small thumbnails: the note becomes a strip along the bottom. */
  compact?: boolean;
  priority?: boolean;
  className?: string;
}

/** Fills its (relative, sized) parent. Falls back to a labelled TasteBite placeholder. */
export function Photo({ src, alt, sizes, note, compact, priority, className = '' }: Props) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span className="absolute inset-0 grid place-content-center justify-items-center gap-2 bg-sand p-2 text-center text-xs font-medium text-muted">
        <svg viewBox="0 0 20 20" className="size-8 text-plum/35" aria-hidden="true">
          <path
            fill="currentColor"
            d="M10 .5A9.5 9.5 0 1 0 19.5 10a3.6 3.6 0 0 1-4.3-3.1 3.6 3.6 0 0 1-3.6-4.3A3.6 3.6 0 0 1 10 .5Z"
          />
        </svg>
        <span>
          <span className="sr-only">{alt}: </span>No photo yet
        </span>
      </span>
    );
  }
  return (
    <>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-cover ${className}`}
        // An image that failed before the page became interactive never fires onError.
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0) setBroken(true);
        }}
        onError={() => setBroken(true)}
      />
      {note && (
        <span
          className={`absolute bg-ink/75 font-medium text-white ${compact ? 'inset-x-0 bottom-0 py-0.5 text-center text-[0.6875rem]' : 'right-2 bottom-2 rounded-md px-2 py-0.5 text-xs'}`}
        >
          {note}
        </span>
      )}
    </>
  );
}
