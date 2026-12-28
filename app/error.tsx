'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import { Message } from '@/components/Message';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });
  return (
    <Message
      title="This page didn’t load"
      action={
        <button type="button" className="btn btn-primary" onClick={retry}>
          Try again
        </button>
      }
    >
      We couldn’t reach BiteBee’s kitchen just now. Nothing has been lost.
    </Message>
  );
}
