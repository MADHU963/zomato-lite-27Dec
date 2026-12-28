import Link from 'next/link';
import { Message } from '@/components/Message';

export default function NotFound() {
  return (
    <Message
      title="We couldn’t find that page"
      action={
        <Link href="/" className="btn btn-primary">
          Go to BiteBee
        </Link>
      }
    >
      It may have moved, or the link may be wrong.
    </Message>
  );
}
