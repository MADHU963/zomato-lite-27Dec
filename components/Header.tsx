import Link from 'next/link';
import type { Place } from '@/lib/types';
import { Icon } from './Icon';
import { LocationPicker } from './Location';
import { TopLinks } from './Nav';
import { SearchBox } from './SearchBox';

export function Header({ name, place }: { name: string | null; place: Place }) {
  return (
    <header className="sticky top-0 z-40 short:static border-b border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-5 py-2 min-[375px]:gap-3 sm:px-8 md:gap-4 xl:gap-5">
        <Link href="/" className="flex min-h-11 shrink-0 items-center rounded-lg">
          <img src="/brand/bitebee-logo.svg" alt="BiteBee home" width={146} height={48} className="h-9 w-auto sm:h-12 lg:h-10 xl:h-12" />
        </Link>
        <LocationPicker place={place} className="ml-auto max-w-44 md:ml-0" />
        <SearchBox className="hidden min-w-0 flex-1 md:block" />
        <TopLinks name={name} />
        <Link href={name ? '/profile' : '/login'} aria-label={name ? `${name}: your profile` : 'Log in'} className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand lg:hidden">
          {name ? name[0]!.toUpperCase() : <Icon name="profile" />}
        </Link>
      </div>
    </header>
  );
}
