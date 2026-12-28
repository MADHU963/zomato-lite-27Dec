import Form from 'next/form';
import { Icon } from './Icon';

export function SearchBox({ query = '', className = '' }: { query?: string; className?: string }) {
  return (
    <Form action="/explore" role="search" className={`relative ${className}`}>
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
      <input key={query} type="search" name="q" defaultValue={query} placeholder="Search restaurants or dishes" aria-label="Search restaurants or dishes" maxLength={60} className="min-h-12 w-full rounded-full border border-field bg-card pr-4 pl-12 text-ellipsis placeholder:text-muted" />
    </Form>
  );
}
