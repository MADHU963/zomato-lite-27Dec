// The choices on Explore, shared by the page address, the search and the screen.

export const PRICES = { low: 'Up to ₹300', mid: '₹300 to ₹600', high: 'Over ₹600' } as const;
export const PRICE_OK: Record<string, (forTwo: number) => boolean> = { low: (p) => p <= 300, mid: (p) => p > 300 && p <= 600, high: (p) => p > 600 };
/** "Near me", in kilometres. */
export const NEAR_KM = 3;

export const SORTS = { nearest: 'Nearest', rating: 'Highest rated', fastest: 'Fastest delivery', popular: 'Most popular', newest: 'Newly added', price: 'Price: low to high' } as const;
export type Sort = keyof typeof SORTS;

export interface Filters {
  q: string;
  category: string;
  pureVeg: boolean;
  /** Food preference: veg, nonveg or vegan. */
  diet: string;
  rated: boolean;
  offers: boolean;
  fast: boolean;
  freeDelivery: boolean;
  open: boolean;
  cuisine: string;
  /** Price for two: low, mid or high. */
  price: string;
  near: boolean;
  sort: Sort;
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
export function parseFilters(p: Record<string, string | string[] | undefined>): Filters {
  const sort = first(p.sort);
  const category = first(p.category);
  return {
    q: first(p.q).trim().slice(0, 60),
    category: category === 'pure-veg' ? '' : category,
    pureVeg: first(p.pureVeg) === '1' || category === 'pure-veg',
    diet: ['veg', 'nonveg', 'vegan'].includes(first(p.diet)) ? first(p.diet) : '',
    rated: first(p.rated) === '1',
    offers: first(p.offers) === '1',
    fast: first(p.fast) === '1',
    freeDelivery: first(p.freeDelivery) === '1',
    open: first(p.open) === '1',
    cuisine: first(p.cuisine).slice(0, 40),
    price: first(p.price) in PRICES ? first(p.price) : '',
    near: first(p.near) === '1',
    sort: sort in SORTS ? (sort as Sort) : 'nearest',
  };
}
