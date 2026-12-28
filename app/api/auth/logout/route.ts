import { endSession } from '@/lib/auth';
import { guardJson } from '@/lib/http';

export const POST = (request: Request) =>
  guardJson(request, async () => {
    await endSession();
    return Response.json({ success: true });
  });
