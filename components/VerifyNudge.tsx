import Link from 'next/link';
import type { User } from '@/lib/types';
import { Icon } from './Icon';

/** Asks a signed-in customer to finish verifying whichever contact still needs it. */
export function VerifyNudge({ user }: { user: User }) {
  const left = [!user.emailVerified && 'email address', !user.mobileVerified && 'mobile number'].filter(Boolean).join(' and ');
  if (!left) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 rounded-2xl bg-bee/40 px-5 py-2">
      <Icon name="profile" />
      <span className="py-1">Keep your account safe: verify your {left}.</span>
      <Link href="/profile#details" className="link flex min-h-11 items-center">
        Verify now
      </Link>
    </p>
  );
}
