'use client';

import { useId, useState } from 'react';
import type { Dish } from '@/lib/types';
import { rupees } from '@/lib/time';
import { useCart } from './Cart';
import { Dialog } from './Dialog';
import { Photo } from './Photo';
import { Quantity } from './Quantity';
import { StarShape } from './Stars';
import { VegMark } from './Veg';

type Chosen = Record<string, string[]>;
const defaults = (dish: Dish): Chosen => Object.fromEntries(dish.options.filter((g) => g.type === 'single').map((g) => [g.id, [g.choices[0]!.id]]));

/** Adds straight away, or opens the choices for dishes that have some. */
export function AddToCart({ dish, shop, open, closedLabel = 'Closed' }: { dish: Dish; shop: { id: number; name: string }; open: boolean; closedLabel?: string }) {
  const cart = useCart();
  const id = useId();
  const [picking, setPicking] = useState(false);
  const [chosen, setChosen] = useState<Chosen>({});
  const [quantity, setQuantity] = useState(1);
  if (dish.price === null) return null;

  const inCart = cart.quantityOf(dish.id);
  const start = () => {
    if (!dish.options.length) return cart.add(shop, [{ dishId: dish.id, quantity: 1, options: {} }], `${dish.name} added`);
    setChosen(defaults(dish));
    setQuantity(1);
    setPicking(true);
  };
  const extra = dish.options.flatMap((g) => g.choices.filter((c) => chosen[g.id]?.includes(c.id))).reduce((sum, c) => sum + c.price, 0);

  return (
    <>
      {inCart > 0 ? (
        <Quantity value={inCart} label={dish.name} onLess={() => cart.removeOne(dish.id)} onMore={start} />
      ) : (
        <button type="button" onClick={start} disabled={!open} className="btn btn-sm btn-outline min-w-24 shadow-soft" aria-label={open ? `Add ${dish.name}` : `${dish.name}: ${closedLabel.toLowerCase()}`}>
          {open ? 'Add' : closedLabel}
        </button>
      )}
      <Dialog
        open={picking}
        onClose={() => setPicking(false)}
        title={dish.name}
        footer={
          <div className="flex items-center gap-4">
            <Quantity value={quantity} label={dish.name} onLess={() => setQuantity(Math.max(1, quantity - 1))} onMore={() => setQuantity(quantity + 1)} />
            <button
              type="button"
              className="btn btn-primary flex-1 px-3"
              onClick={() => {
                setPicking(false);
                cart.add(shop, [{ dishId: dish.id, quantity, options: chosen }], `${dish.name} added`);
              }}
            >
              Add for {rupees((dish.price + extra) * quantity)}
            </button>
          </div>
        }
      >
        <div className="grid gap-6">
          <div>
            <div className="relative aspect-[2/1] overflow-hidden rounded-2xl">
              <Photo src={dish.imageUrl} alt="" sizes="480px" />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <VegMark isVeg={dish.isVeg} isVegan={dish.isVegan} />
              {dish.averageRating !== null && (
                <span className="inline-flex items-center gap-1 font-semibold">
                  <StarShape className="size-4 text-star" />
                  {dish.averageRating.toFixed(1)}
                  <span className="sr-only"> out of 5</span>
                </span>
              )}
              <span className="ml-auto text-lg font-semibold">{rupees(dish.price)}</span>
            </div>
            {dish.description && <p className="mt-1 text-muted">{dish.description}</p>}
          </div>
          {dish.options.map((group) => (
            <fieldset key={group.id}>
              <legend className="mb-1 text-lg font-semibold">
                {group.name} {group.type === 'multi' && <span className="text-base font-normal text-muted">(optional)</span>}
              </legend>
              {group.choices.map((choice) => {
                const on = chosen[group.id]?.includes(choice.id) ?? false;
                return (
                  <label key={choice.id} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-line last:border-0">
                    <input
                      type={group.type === 'single' ? 'radio' : 'checkbox'}
                      name={`${id}-${group.id}`}
                      checked={on}
                      onChange={() =>
                        setChosen((c) => {
                          const now = c[group.id] ?? [];
                          return { ...c, [group.id]: group.type === 'single' ? [choice.id] : on ? now.filter((x) => x !== choice.id) : [...now, choice.id] };
                        })
                      }
                      className="size-5 accent-brand"
                    />
                    <span className="flex-1">{choice.name}</span>
                    <span className="text-muted">{choice.price ? `+${rupees(choice.price)}` : ''}</span>
                  </label>
                );
              })}
            </fieldset>
          ))}
        </div>
      </Dialog>
    </>
  );
}
