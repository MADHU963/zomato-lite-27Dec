import type { ReactNode } from 'react';

export function AuthShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-md px-5 pt-8 sm:pt-12">
      <img src="/brand/bitebee-mascot.svg" alt="" width={88} height={88} className="mx-auto" />
      <h1 className="mt-3 text-center text-3xl font-semibold">{title}</h1>
      <p className="mt-1 mb-6 text-center text-lg text-muted">{intro}</p>
      <div className="panel">{children}</div>
    </main>
  );
}
