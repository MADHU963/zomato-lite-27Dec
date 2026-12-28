import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Header } from '@/components/Header';
import { ReviewWizard } from '@/components/ReviewWizard';
import { getReviewForm } from '@/lib/restaurants';
import { pageTitle } from '@/lib/title';
import { parseId } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ restaurantId: string }> };

const load = cache(async (rawId: string) => {
  const id = parseId(rawId);
  return id ? getReviewForm(id) : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const form = await load((await params).restaurantId);
  return { title: form ? pageTitle(`Review ${form.restaurant.name}`) : 'Not found' };
}

export default async function ReviewPage({ params }: Props) {
  const form = await load((await params).restaurantId);
  if (!form) notFound();
  return (
    <>
      <Header />
      <main className="mx-auto max-w-xl px-5 pt-4 pb-16 sm:pt-8">
        <ReviewWizard restaurant={form.restaurant} dishes={form.dishes} />
      </main>
    </>
  );
}
