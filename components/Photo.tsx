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

/** Fills its (relative, sized) parent. Falls back to a labelled BiteBee placeholder. */
export function Photo({ src, alt, sizes, note, compact, priority, className = '' }: Props) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span className="absolute inset-0 grid place-content-center justify-items-center gap-2 bg-sand p-2 text-center text-xs font-medium text-muted">
        <img src="/brand/bitebee-mascot.svg" alt="" className="size-10 opacity-60" />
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
        // Our own food photos are already small WebP files.
        unoptimized={src.startsWith('/images/food/')}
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
