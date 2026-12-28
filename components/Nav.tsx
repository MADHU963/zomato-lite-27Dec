'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from './Cart';
import { Icon, type IconName } from './Icon';

const LINKS: [string, string, IconName][] = [
  ['/', 'Home', 'home'],
  ['/explore', 'Explore', 'explore'],
  ['/offers', 'Offers', 'offers'],
  ['/orders', 'My Orders', 'orders'],
];
const isOn = (path: string, href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));

function CartCount() {
  const { count } = useCart();
  if (!count) return null;
  return (
    <span key={count} className="grid min-w-5 animate-pop place-items-center rounded-full bg-brand px-1 text-xs leading-5 font-bold text-white">
      {count}
      <span className="sr-only"> {count === 1 ? 'item' : 'items'}</span>
    </span>
  );
}

export function TopLinks({ name }: { name: string | null }) {
  const path = usePathname();
  const style = (on: boolean) => `flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold xl:px-2.5 whitespace-nowrap hover:text-brand ${on ? 'text-brand' : ''}`;
  return (
    <nav aria-label="Main" className="hidden items-center lg:flex">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} className={style(isOn(path, href))} aria-current={isOn(path, href) ? 'page' : undefined}>
          {label}
        </Link>
      ))}
      <Link href={name ? '/profile' : '/login'} className={style(isOn(path, '/profile'))}>
        <Icon name="profile" />
        <span className={`max-w-28 truncate ${name ? 'lg:max-xl:sr-only' : ''}`}>{name ?? 'Log in'}</span>
      </Link>
      <Link href="/cart" className={style(isOn(path, '/cart'))}>
        <Icon name="cart" />
        <span className="lg:max-xl:sr-only">Cart</span>
        <CartCount />
      </Link>
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  const links: [string, string, IconName][] = [...LINKS.map(([h, l, i]): [string, string, IconName] => [h, l === 'My Orders' ? 'Orders' : l, i]), ['/cart', 'Cart', 'cart'], ['/profile', 'Profile', 'profile']];
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto grid max-w-2xl grid-cols-6 short:max-w-3xl">
        {links.map(([href, label, icon]) => {
          const on = isOn(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? 'page' : undefined} className={`relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium short:min-h-11 short:flex-row short:gap-1 ${on ? 'text-brand' : 'text-muted'}`}>
                <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors short:w-8 duration-150 ${on ? 'bg-brand text-white' : ''}`}>
                  <Icon name={icon} />
                </span>
                {label}
                {href === '/cart' && (
                  <span className="absolute top-0.5 left-[calc(50%+8px)] short:static">
                    <CartCount />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** A shortcut back to the cart while browsing on a phone. */
export function CartBar() {
  const { count, restaurantName, ready } = useCart();
  const path = usePathname();
  if (!ready || !count || !/^\/($|explore|offers|restaurant)/.test(path)) return null;
  return (
    <Link href="/cart" className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex min-h-14 max-w-xl short:bottom-[calc(3.25rem+env(safe-area-inset-bottom))] short:mr-0 short:min-h-11 short:max-w-60 short:rounded-full animate-rise items-center justify-between gap-4 rounded-2xl bg-brand px-5 text-white shadow-lift lg:hidden">
      <span className="min-w-0">
        <span className="block font-semibold">
          {count} {count === 1 ? 'item' : 'items'}
        </span>
        <span className="block truncate text-sm short:hidden">{restaurantName}</span>
      </span>
      <span className="flex items-center gap-1 font-semibold">
        View cart <Icon name="right" />
      </span>
    </Link>
  );
}
