'use client';

import { useRouter, useSearchParams } from 'next/navigation';

/** A dropdown that is part of the page address. `any` adds a choice that clears it. */
export function FilterSelect({ label, name, options, value, any }: { label: string; name: string; options: Record<string, string>; value: string; any?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <label className="grid min-w-0 gap-1 text-sm font-medium">
      {label}
      <select
        className={`min-h-11 w-full rounded-xl border bg-card px-2 text-ellipsis sm:px-3 text-base ${any && value ? 'border-brand bg-brand-soft' : 'border-field'}`}
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(params);
          if (e.target.value) next.set(name, e.target.value);
          else next.delete(name);
          next.delete('all');
          router.push(`/explore?${next}`, { scroll: false });
        }}
      >
        {any && <option value="">{any}</option>}
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
