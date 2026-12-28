import { guardUser } from '@/lib/api';
import { fail } from '@/lib/http';
import { advanceOrder } from '@/lib/orders';

/** Demo only: moves the simulated delivery on by one step. */
export const POST = (request: Request, { params }: { params: Promise<{ number: string }> }) =>
  guardUser(request, async (user, { from }) => {
    const moved = await advanceOrder(user.id, (await params).number, String(from ?? ''));
    return moved ? Response.json({ success: true }) : fail(409, 'This order has already moved on.');
  });
