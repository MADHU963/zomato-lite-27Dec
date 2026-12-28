import { guardUser } from '@/lib/api';
import { fail } from '@/lib/http';
import { cancelOrder } from '@/lib/orders';

export const POST = (request: Request, { params }: { params: Promise<{ number: string }> }) =>
  guardUser(request, async (user) => {
    const cancelled = await cancelOrder(user.id, (await params).number);
    return cancelled ? Response.json({ success: true }) : fail(409, 'The kitchen has started cooking, so this order can’t be cancelled.');
  });
