import Link from 'next/link';

export function Header() {
  return (
    <header className="mx-auto max-w-6xl px-5 py-4 sm:px-8">
      <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg font-display text-2xl font-extrabold text-plum">
        <svg viewBox="0 0 20 20" className="size-6" aria-hidden="true">
          <path
            fill="currentColor"
            d="M10 .5A9.5 9.5 0 1 0 19.5 10a3.6 3.6 0 0 1-4.3-3.1 3.6 3.6 0 0 1-3.6-4.3A3.6 3.6 0 0 1 10 .5Z"
          />
        </svg>
        TasteBite
      </Link>
    </header>
  );
}
