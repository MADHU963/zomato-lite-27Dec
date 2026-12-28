import type { VegType } from '@/lib/types';

/** The familiar square mark: green for vegetarian, red for non-vegetarian. */
export function VegMark({ isVeg, isVegan }: { isVeg: boolean | null; isVegan?: boolean }) {
  if (isVeg === null) return null;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span role="img" aria-label={isVeg ? 'Vegetarian' : 'Non-vegetarian'} title={isVeg ? 'Vegetarian' : 'Non-vegetarian'} className={`grid size-4 place-items-center rounded-[3px] border-2 ${isVeg ? 'border-veg' : 'border-nonveg'}`}>
        <span className={`size-1.5 rounded-full ${isVeg ? 'bg-veg' : 'bg-nonveg'}`} />
      </span>
      {isVegan && <span className="text-xs font-semibold text-veg">Vegan</span>}
    </span>
  );
}

export function VegBadge({ type }: { type: VegType }) {
  if (type === 'mixed') return null;
  return type === 'pure_veg' ? (
    <span className="rounded-md bg-veg px-2 py-0.5 text-xs font-bold tracking-wide whitespace-nowrap text-white">PURE VEG</span>
  ) : (
    <span className="rounded-md bg-veg-soft px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-veg">Veg-friendly</span>
  );
}
