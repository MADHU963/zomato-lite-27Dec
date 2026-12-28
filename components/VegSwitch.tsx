import Link from 'next/link';
import { VegMark } from './Veg';

/** Vegetarian food only, on or off. A link, so the choice is part of the page address and Back undoes it. */
export function VegSwitch({ on, href }: { on: boolean; href: string }) {
  return (
    <Link href={href} scroll={false} aria-label={on ? 'Veg food only is on. Show all food' : 'Show veg food only'} className="flex min-h-12 shrink-0 items-center gap-2.5 rounded-full border border-line bg-card px-4 shadow-soft">
      <span className="text-sm font-bold tracking-wide text-veg">VEG</span>
      <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors duration-150 ${on ? 'justify-end bg-veg' : 'bg-star-empty'}`}>
        <span className="grid size-5 place-items-center rounded-md bg-card" aria-hidden="true">
          <VegMark isVeg />
        </span>
      </span>
    </Link>
  );
}
