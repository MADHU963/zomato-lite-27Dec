import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/AuthForms';
import { AuthShell } from '@/components/AuthShell';
import { getUser } from '@/lib/auth';
import { safeNext } from '@/lib/client';

export const metadata: Metadata = { title: 'Welcome back' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const to = safeNext(typeof next === 'string' ? next : null);
  if (await getUser()) redirect(to);
  return (
    <AuthShell title="Welcome back" intro="Log in to order and track your food.">
      <LoginForm next={to} />
    </AuthShell>
  );
}
