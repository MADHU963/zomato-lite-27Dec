'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

/** A row that scrolls sideways: swipe it on a touch screen, or use the arrows on tablets and computers. */
export function ScrollRow({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const el = row.current!;
    const measure = () => {
      const left = el.scrollLeft > 8;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 8;
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(el);
    el.addEventListener('scroll', measure, { passive: true });
    return () => {
      resized.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, []);

  const arrow = (side: 'left' | 'right') => (
    <button
      type="button"
      aria-label={`${label}: ${side === 'left' ? 'back' : 'more'}`}
      disabled={!more[side]}
      onClick={() => row.current!.scrollBy({ left: (side === 'left' ? -0.9 : 0.9) * row.current!.clientWidth, behavior: 'smooth' })}
      className={`absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-line bg-card text-brand shadow-lift transition-opacity duration-150 hover:bg-brand-soft disabled:pointer-events-none disabled:opacity-0 md:grid ${side === 'left' ? '-left-5' : '-right-5'}`}
    >
      <Icon name={side} />
    </button>
  );
  return (
    <div className="relative">
      <ul ref={row} className={`shelf ${className}`}>
        {children}
      </ul>
      {arrow('left')}
      {arrow('right')}
    </div>
  );
}
