import type { RestaurantCard } from './types.ts';

const clock = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return `${h! % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h! < 12 ? 'am' : 'pm'}`;
};

export function statusText(r: Pick<RestaurantCard, 'status' | 'opensAt'>) {
  return {
    open: 'Open and accepting orders',
    closed: `Closed now, opens ${clock(r.opensAt)}`,
    closed_temporarily: 'Closed temporarily',
    unavailable: 'Currently unavailable',
    outside: 'Outside delivery area',
  }[r.status];
}
