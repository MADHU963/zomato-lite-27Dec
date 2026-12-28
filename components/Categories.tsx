import Link from 'next/link';
import { ScrollRow } from './ScrollRow';

export function Categories({ categories, active }: { categories: { slug: string; name: string; imageUrl: string }[]; active?: string }) {
  return (
    <nav aria-label="Food categories">
      <ScrollRow label="Food categories" className="gap-3 pb-3 sm:gap-5 lg:grid lg:grid-cols-12 lg:gap-2">
        {categories.map((c) => {
          const on = c.slug === active;
          return (
            <li key={c.slug} className="w-20 sm:w-24 lg:w-auto">
              <Link href={on ? '/explore' : `/explore?category=${c.slug}`} aria-current={on ? 'true' : undefined} className="group block rounded-xl text-center">
                <span className={`mx-auto block size-18 overflow-hidden rounded-full border-3 bg-sand transition-colors duration-150 sm:size-22 lg:size-18 xl:size-22 ${on ? 'border-brand' : 'border-transparent group-hover:border-pink'}`}>
                  <img src={c.imageUrl} alt="" width={96} height={96} loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                </span>
                <span className={`mt-1.5 block text-sm leading-tight font-medium ${on ? 'text-brand' : ''}`}>{c.name}</span>
              </Link>
            </li>
          );
        })}
      </ScrollRow>
    </nav>
  );
}
