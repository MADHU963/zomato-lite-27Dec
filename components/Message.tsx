import type { ReactNode } from 'react';
import { Header } from './Header';

export function Message({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-xl px-5 py-20">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-3 mb-8 text-lg text-muted">{children}</p>
        {action}
      </main>
    </>
  );
}
