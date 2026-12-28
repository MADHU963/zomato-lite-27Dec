import Image from 'next/image';
import Link from 'next/link';
import logo from '@/public/images/tastebite-logo.png';

export function Header() {
  return (
    <header className="mx-auto max-w-6xl px-5 py-3 sm:px-8">
      <Link href="/" className="inline-block rounded-lg">
        <Image src={logo} alt="TasteBite" sizes="210px" priority className="h-16 w-auto sm:h-20" />
      </Link>
    </header>
  );
}
