import { Header } from '@/components/Header';

export default function Loading() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl animate-pulse sm:px-8" aria-busy="true">
        <p className="sr-only" role="status">
          Loading the restaurant…
        </p>
        <div className="aspect-[16/10] bg-sand sm:aspect-[21/9] sm:rounded-3xl" />
        <div className="grid gap-4 px-5 pt-10 sm:px-0">
          <div className="h-12 w-72 rounded-lg bg-sand" />
          <div className="h-6 w-40 rounded-lg bg-sand" />
          <div className="h-13 w-full rounded-xl bg-sand lg:w-88" />
        </div>
      </main>
    </>
  );
}
