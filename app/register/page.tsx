import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/AuthForms';
import { AuthShell } from '@/components/AuthShell';
import { getUser } from '@/lib/auth';
import { safeNext } from '@/lib/client';

export const metadata: Metadata = { title: 'Create your account' };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const to = safeNext(typeof next === 'string' ? next : null);
  if (await getUser()) redirect(to);
  return (
    <AuthShell title="Create your account" intro="We’ll check your email and mobile number with a one-time password (OTP).">
      <RegisterForm next={to} />
    </AuthShell>
  );
}
