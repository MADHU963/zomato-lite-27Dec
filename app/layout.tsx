import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Fragment, Suspense, type ReactNode } from 'react';
import '@fontsource-variable/figtree';
import '@fontsource-variable/fredoka';
import { CartProvider } from '@/components/Cart';
import { Header } from '@/components/Header';
import { LocationProvider } from '@/components/Location';
import { BottomNav, CartBar } from '@/components/Nav';
import { NavProgress } from '@/components/NavProgress';
import { getUser } from '@/lib/auth';
import { getPlace } from '@/lib/place';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'BiteBee | A little bite of happiness', template: '%s | BiteBee' },
  applicationName: 'BiteBee',
  description: 'Discover restaurants, order food and share honest reviews. A demo food-ordering app.',
};
export const viewport: Viewport = { themeColor: '#ffffff' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The page itself still loads if the database is unreachable; it shows its own error.
  const [user, place] = await Promise.all([getUser().catch(() => null), getPlace().catch(() => null)]);
  return (
    <html lang="en">
      <body>
        <Suspense>
          <NavProgress />
        </Suspense>
        <CartProvider>
          <LocationProvider place={place} signedIn={user !== null}>
            <Header name={user?.name.split(' ')[0] ?? null} />
            <div className="min-h-[70vh]">
              {/* Keep this keyed Fragment. React loses its place while hydrating if a plain element's direct child is still loading, and redraws the page. */}
              <Fragment key="page">{children}</Fragment>
            </div>
            <footer className="mt-16 border-t border-line bg-blue-soft pb-40 lg:pb-10">
              <div className="mx-auto grid max-w-7xl gap-6 px-5 pt-10 sm:px-8 md:grid-cols-[auto_1fr] md:gap-14">
                <div>
                  <img src="/brand/bitebee-logo.svg" alt="BiteBee" width={146} height={48} loading="lazy" />
                  <p className="mt-2 font-display text-lg text-blue">A little bite of happiness.</p>
                </div>
                <div className="max-w-prose text-muted">
                  <p>
                    <strong className="text-ink">BiteBee is a demo.</strong> Except for TasteBite, the restaurants are fictional. Payments and deliveries are simulated: no money moves and no food arrives. The cities, delivery areas and coordinates are samples, so distances
                    and delivery times are estimates. Food photos are stock images from Unsplash, and some dishes have drawings.
                  </p>
                  <p className="mt-3">
                  Questions? Mail us at <a href="mailto:bitebee@gmail.com" className="link inline-block min-h-11 content-center">bitebee@gmail.com</a>
                </p>
                <p className="flex flex-wrap gap-x-5">
                    <Link href="/explore" className="link min-h-11 content-center">Explore restaurants</Link>
                    <Link href="/offers" className="link min-h-11 content-center">Offers</Link>
                    <Link href="/restaurant/1" className="link min-h-11 content-center">TasteBite reviews</Link>
                  </p>
                </div>
              </div>
            </footer>
            <CartBar />
            <BottomNav />
          </LocationProvider>
        </CartProvider>
      </body>
    </html>
  );
}
