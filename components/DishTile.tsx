import Link from 'next/link';
import type { Dish } from '@/lib/types';
import { rupees } from '@/lib/time';
import { AddToCart } from './AddToCart';
import { Photo } from './Photo';
import { StarShape } from './Stars';
import { VegMark } from './Veg';

/** `row` lays the tile on its side on phones, so long menus stay short. `showShop` names and links the restaurant, for lists that mix several. */
export function DishTile({ dish, shop, open, closedLabel, showShop, row }: { dish: Dish; shop: { id: number; name: string }; open: boolean; closedLabel?: string; showShop?: boolean; row?: boolean }) {
  return (
    <article className={`group flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-soft transition-shadow duration-200 hover:shadow-lift ${row ? 'max-sm:grid max-sm:grid-cols-[8rem_1fr]' : ''}`}>
      <div className={`relative overflow-hidden ${row ? 'max-sm:min-h-36 sm:aspect-[4/3]' : 'aspect-[4/3]'}`}>
        <Photo src={dish.imageUrl} alt={dish.name} sizes="(min-width: 1024px) 300px, 60vw" className="transition-transform duration-300 group-hover:scale-105" />
        {dish.isBestseller && <span className="absolute top-2 left-2 rounded-md bg-bee px-2 py-0.5 text-xs font-bold text-ink">Bestseller</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex min-h-5 items-center justify-between gap-2">
          <VegMark isVeg={dish.isVeg} isVegan={dish.isVegan} />
          {dish.averageRating !== null && (
            <span className="inline-flex items-center gap-1 text-sm font-semibold">
              <StarShape className="size-4 text-star" />
              {dish.averageRating.toFixed(1)}
              <span className="font-normal text-muted">({dish.ratingCount})</span>
            </span>
          )}
        </div>
        <h3 className="mt-1.5 text-lg leading-snug font-medium">{dish.name}</h3>
        {showShop ? (
          <Link href={`/restaurant/${shop.id}`} className="link inline-flex min-h-11 items-center self-start font-medium">
            {shop.name}
          </Link>
        ) : (
          dish.description && <p className="mt-1 line-clamp-3 text-[0.9375rem] leading-snug text-muted">{dish.description}</p>
        )}
        {dish.price !== null && (
          <div className="mt-auto flex items-center justify-between gap-2 pt-4">
            <span className="text-lg font-semibold">{rupees(dish.price)}</span>
            <AddToCart dish={dish} shop={shop} open={open} closedLabel={closedLabel} />
          </div>
        )}
      </div>
    </article>
  );
}
