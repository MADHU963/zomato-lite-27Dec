'use client';

import Image from 'next/image';
import { useRef } from 'react';

/** Review photo thumbnail that opens larger. */
export function PhotoButton({ url, dishName, reviewer }: { url: string; dishName: string; reviewer: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const alt = `${dishName}, photo by ${reviewer}`;
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={`Open larger: ${alt}`}
        className="relative size-24 overflow-hidden rounded-lg bg-sand"
      >
        <Image src={url} alt="" fill sizes="96px" className="object-cover" />
      </button>
      <dialog
        ref={dialog}
        aria-label={alt}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="m-auto max-w-[min(56rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-card"
      >
        {/* Already sized and compressed when it was uploaded. */}
        <img src={url} alt={alt} loading="lazy" className="max-h-[calc(100dvh-8rem)] w-auto max-w-full" />
        <div className="flex items-center justify-between gap-4 py-2 pr-2 pl-5">
          <p className="font-medium">{dishName}</p>
          <button type="button" onClick={() => dialog.current?.close()} className="btn btn-quiet min-h-11 text-base">
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
