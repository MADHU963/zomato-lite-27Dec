import type { ReactNode } from 'react';

export function Message({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-14 text-center">
      <img src="/brand/bitebee-mascot.svg" alt="" width={112} height={112} className="mx-auto mb-5" />
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-3 mb-8 text-lg text-muted">{children}</p>
      {action}
    </main>
  );
}
