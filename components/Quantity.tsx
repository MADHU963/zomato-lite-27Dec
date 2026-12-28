import { Icon } from './Icon';

export function Quantity({ value, label, onLess, onMore }: { value: number; label: string; onLess: () => void; onMore: () => void }) {
  const button = 'grid size-11 place-items-center rounded-full hover:bg-brand-dark disabled:opacity-50';
  return (
    <div role="group" aria-label={`Quantity of ${label}`} className="inline-flex items-center rounded-full bg-brand text-white">
      <button type="button" className={button} onClick={onLess} aria-label={`One less ${label}`}>
        <Icon name="minus" className="size-4" />
      </button>
      <span key={value} className="min-w-6 animate-pop text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={button} onClick={onMore} disabled={value >= 20} aria-label={`One more ${label}`}>
        <Icon name="plus" className="size-4" />
      </button>
    </div>
  );
}
