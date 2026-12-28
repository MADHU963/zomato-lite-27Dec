import Link from 'next/link';
import type { ReactNode } from 'react';
import { ScrollRow } from './ScrollRow';

/** A titled row that scrolls sideways. */
export function Shelf({ title, note, href, width, children }: { title: string; note?: string; href?: string; width: string; children: ReactNode[] }) {
  if (!children.length) return null;
  const id = title.toLowerCase().replace(/[^a-z]+/g, '-');
  return (
    <section aria-labelledby={id}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div className="marked">
          <h2 id={id} className="text-2xl font-semibold">
            {title}
          </h2>
          {note && <p className="text-muted">{note}</p>}
        </div>
        {href && (
          <Link href={href} className="link flex min-h-11 shrink-0 items-center" aria-label={`See all: ${title}`}>
            See all
          </Link>
        )}
      </div>
      <ScrollRow label={title}>
        {children.map((child, i) => (
          <li key={i} className={width}>
            {child}
          </li>
        ))}
      </ScrollRow>
    </section>
  );
}
