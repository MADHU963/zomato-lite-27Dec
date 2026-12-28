import type { Metadata } from 'next';
import { ResetForm } from '@/components/AuthForms';
import { AuthShell } from '@/components/AuthShell';

export const metadata: Metadata = { title: 'Reset your password' };

export default function ForgotPassword() {
  return (
    <AuthShell title="Reset your password" intro="We’ll check your mobile number first.">
      <ResetForm />
    </AuthShell>
  );
}
