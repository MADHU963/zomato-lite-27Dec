import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AddressBook, DetailsForm, LogoutButton, PasswordForm, PaymentPreference } from '@/components/ProfileForms';
import { RestaurantCard } from '@/components/RestaurantCard';
import { listAddresses } from '@/lib/addresses';
import { requireUser } from '@/lib/auth';
import { getCatalog } from '@/lib/catalog';
import { db } from '@/lib/db';
import { STATUS } from '@/lib/order-text';
import { listOrders } from '@/lib/orders';
import { getPlace } from '@/lib/place';
import { dateTime, rupees } from '@/lib/time';

export const metadata: Metadata = { title: 'Your profile' };

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="panel" aria-labelledby={id}>
      <h2 id={id} className="mb-4 text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function ProfilePage() {
  const user = await requireUser('/profile');
  const [addresses, orders, favourites, { restaurants }] = await Promise.all([
    listAddresses(user.id),
    listOrders(user.id),
    db().query('select restaurant_id as id from user_favourites where user_id = $1 order by created_at desc', [user.id]),
    getPlace().then(getCatalog),
  ]);
  const saved = favourites.flatMap((f) => restaurants.find((r) => r.id === f.id) ?? []);
  const news = orders
    .flatMap((o) => o.events.map((e) => ({ ...e, order: o })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="min-w-0 text-3xl font-semibold break-words sm:text-4xl">Hi, {user.name}</h1>
        <LogoutButton />
      </div>
      <div className="grid items-start gap-6 md:grid-cols-2">
        <div className="grid gap-6">
          <Section id="details" title="Personal information">
            <DetailsForm user={user} />
          </Section>
          <Section id="addresses" title="Saved addresses">
            <AddressBook saved={addresses} />
          </Section>
          <Section id="security" title="Account security">
            <PasswordForm hasPassword={user.hasPassword} />
          </Section>
        </div>
        <div className="grid gap-6">
          <Section id="history" title="Order history">
            {orders.length ? (
              <ul className="divide-y divide-line">
                {orders.slice(0, 3).map((o) => (
                  <li key={o.number}>
                    <Link href={`/orders/${o.number}`} className="flex justify-between gap-4 rounded-lg py-3 hover:text-brand">
                      <span>
                        <strong>{o.restaurant.name}</strong>
                        <br />
                        {STATUS[o.status]}
                      </span>
                      <span>{rupees(o.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">You haven’t ordered yet.</p>
            )}
            <Link href="/orders" className="link inline-block min-h-11 content-center">
              See all orders
            </Link>
          </Section>
          <Section id="notifications" title="Notifications">
            {news.length ? (
              <ul className="grid gap-3">
                {news.map((n) => (
                  <li key={n.order.number + n.status}>
                    <Link href={`/orders/${n.order.number}`} className="block rounded-lg hover:text-brand">
                      <strong>{STATUS[n.status as keyof typeof STATUS]}</strong>: {n.order.restaurant.name}
                      <span className="block text-sm text-muted">{dateTime.format(new Date(n.at))}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">Updates about your orders will appear here.</p>
            )}
          </Section>
          <Section id="payment" title="Payment preference">
            <PaymentPreference initial={user.preferredPayment} />
          </Section>
        </div>
      </div>
      <section aria-labelledby="favourites" className="mt-10">
        <h2 id="favourites" className="mb-4 text-2xl font-semibold">
          Favourite restaurants
        </h2>
        {saved.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((r) => (
              <li key={r.id}>
                <RestaurantCard r={r} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-lg text-muted">Tap Save on a restaurant and you’ll find it here.</p>
        )}
      </section>
    </main>
  );
}
