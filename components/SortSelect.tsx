'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export function SortSelect({ options, value }: { options: Record<string, string>; value: string }) {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <label className="flex items-center gap-2 font-medium">
      Sort by
      <select
        className="min-h-11 rounded-xl border border-field bg-card px-3"
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(params);
          next.set('sort', e.target.value);
          router.push(`/explore?${next}`, { scroll: false });
        }}
      >
        {Object.entries(options).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
