'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Icon } from './Icon';
import { Photo } from './Photo';

const EVERYWHERE = [
  { title: '30% off your first order', text: 'Use WELCOME30, up to ₹120 off.', action: 'Get the code', href: '/offers#WELCOME30', image: '/images/food/cover-pizza-planet.webp', tint: 'from-[#8f1f4e] via-[#8f1f4e]/85' },
  { title: 'Free delivery, our treat', text: 'Use FREEDEL on orders of ₹299 or more.', action: 'Get the code', href: '/offers#FREEDEL', image: '/images/food/cover-burger-junction.webp', tint: 'from-[#1f4f8a] via-[#1f4f8a]/85' },
  { title: 'Weekend food festival', text: '15% off every Saturday and Sunday.', action: 'See the offer', href: '/offers#WEEKEND15', image: '/images/food/cover-promo-feast.webp', tint: 'from-[#1b6640] via-[#1b6640]/85' },
  { title: 'Most loved dishes', text: 'The restaurants people rate highest.', action: 'Explore favourites', href: '/explore?sort=rating', image: '/images/food/cover-promo-loved.webp', tint: 'from-[#293447] via-[#293447]/85' },
];

/** `offer` is the coupon that only works in the customer's city. */
export function Promos({ city, offer }: { city: string; offer: { code: string; title: string } | null }) {
  const PROMOS = [
    ...(offer ? [{ title: offer.title, text: `Only in ${city}. Use ${offer.code}.`, action: 'Get the code', href: `/offers#${offer.code}`, image: '/images/food/cover-promo-feast.webp', tint: 'from-[#8f1f4e] via-[#8f1f4e]/85' }] : []),
    ...EVERYWHERE,
  ];
  const list = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const go = (to: number) => {
    const slide = list.current?.children[to] as HTMLElement | undefined;
    if (slide) list.current!.scrollTo({ left: slide.offsetLeft - (list.current!.firstElementChild as HTMLElement).offsetLeft, behavior: 'smooth' });
  };
  return (
    <section aria-label="Promotions" className="relative">
      <ul
        ref={list}
        className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto rounded-3xl [scrollbar-width:none]"
        onScroll={(e) => {
          const slide = e.currentTarget.firstElementChild as HTMLElement;
          setAt(Math.round(e.currentTarget.scrollLeft / (slide.offsetWidth + 16)));
        }}
      >
        {PROMOS.map((p, i) => (
          <li key={p.title} className="relative aspect-[16/10] min-h-60 w-full shrink-0 snap-start overflow-hidden rounded-3xl sm:aspect-[5/2] lg:aspect-[3.4/1]">
            <Photo src={p.image} alt="" sizes="(min-width: 1280px) 1216px, 100vw" priority={i === 0} />
            <div className={`absolute inset-0 flex flex-col items-start justify-center bg-gradient-to-r to-transparent ${p.tint} p-6 pb-10 text-white sm:p-12`}>
              <h2 className="max-w-[14ch] text-3xl leading-tight font-semibold sm:text-5xl">{p.title}</h2>
              <p className="mt-2 max-w-[26ch] text-lg">{p.text}</p>
              <Link href={p.href} className="btn btn-sm mt-4 bg-bee text-ink hover:bg-white">
                {p.action}
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <div className="absolute right-3 bottom-1 flex items-center sm:right-5 sm:bottom-4">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous promotion" className="grid size-11 place-items-center rounded-full text-white disabled:opacity-40">
          <Icon name="left" />
        </button>
        <span className="flex gap-1.5" aria-hidden="true">
          {PROMOS.map((p, i) => (
            <span key={p.title} className={`h-2 rounded-full transition-all duration-200 ${i === at ? 'w-6 bg-bee' : 'w-2 bg-white/70'}`} />
          ))}
        </span>
        <span className="sr-only" aria-live="polite">
          Promotion {at + 1} of {PROMOS.length}
        </span>
        <button type="button" onClick={() => go(at + 1)} disabled={at === PROMOS.length - 1} aria-label="Next promotion" className="grid size-11 place-items-center rounded-full text-white disabled:opacity-40">
          <Icon name="right" />
        </button>
      </div>
    </section>
  );
}
