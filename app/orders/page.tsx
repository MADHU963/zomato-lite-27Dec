import type { Metadata } from 'next';
import Link from 'next/link';
import { Message } from '@/components/Message';
import { ReorderButton } from '@/components/ReorderButton';
import { requireUser } from '@/lib/auth';
import { isActive, STATUS } from '@/lib/order-text';
import { listOrders } from '@/lib/orders';
import { dateTime, rupees } from '@/lib/time';
import type { Order } from '@/lib/types';

export const metadata: Metadata = { title: 'My orders' };

const TABS: [string, string, (o: Order) => boolean][] = [
  ['active', 'Active', (o) => isActive(o.status)],
  ['past', 'Past', (o) => o.status === 'delivered'],
  ['cancelled', 'Cancelled', (o) => o.status === 'cancelled'],
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireUser('/orders');
  const [orders, { show }] = await Promise.all([listOrders(user.id), searchParams]);
  if (!orders.length) {
    return (
      <Message title="No orders yet" action={<Link href="/explore" className="btn btn-primary">Order something tasty</Link>}>
        Your orders will appear here, ready to track or repeat.
      </Message>
    );
  }
  // Without a choice, open the first tab that has something in it.
  const tab = TABS.find(([key]) => key === show) ?? TABS.find(([, , fits]) => orders.some(fits))!;
  const list = orders.filter(tab[2]);
  return (
    <main className="mx-auto max-w-3xl px-5 pt-6 sm:px-8 sm:pt-8">
      <h1 className="text-3xl font-semibold sm:text-4xl">My orders</h1>
      <nav aria-label="Order lists" className="mt-5 mb-6 flex gap-2">
        {TABS.map(([key, label, fits]) => (
          <Link key={key} href={`/orders?show=${key}`} aria-current={key === tab[0] ? 'page' : undefined} className={`chip ${key === tab[0] ? 'chip-on' : ''}`}>
            {label} ({orders.filter(fits).length})
          </Link>
        ))}
      </nav>
      {!list.length && <p className="panel text-lg">No {tab[1].toLowerCase()} orders.</p>}
      <ul className="grid gap-4">
        {list.map((o) => (
          <li key={o.number} className="panel">
            <div className="flex items-start gap-4">
              <img src={o.restaurant.logoUrl ?? '/brand/bitebee-mascot.svg'} alt="" width={56} height={56} className="size-14 rounded-xl border border-line object-cover" />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold">{o.restaurant.name}</h2>
                <p className="text-[0.9375rem] text-muted">
                  {o.number} • {dateTime.format(new Date(o.createdAt))}
                </p>
              </div>
              <span className="text-lg font-semibold">{rupees(o.total)}</span>
            </div>
            <p className="mt-3">{o.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className={`font-semibold ${o.status === 'cancelled' ? 'text-error' : 'text-veg'}`}>{STATUS[o.status]}</p>
              <div className="flex flex-wrap gap-2">
                {!isActive(o.status) && <ReorderButton order={o} />}
                {o.status === 'delivered' && !o.reviewed && (
                  <Link href={`/orders/${o.number}/review`} className="btn btn-sm btn-outline">
                    Review
                  </Link>
                )}
                <Link href={o.status === 'payment_pending' ? `/orders/${o.number}/pay` : `/orders/${o.number}`} className="btn btn-sm btn-primary">
                  {o.status === 'payment_pending' ? 'Complete payment' : isActive(o.status) ? 'Track order' : 'View details'}
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
