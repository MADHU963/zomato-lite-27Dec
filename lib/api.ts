import { getUser } from './auth.ts';
import { fail, guardJson } from './http.ts';
import type { User } from './types.ts';

/** guardJson for routes that need a signed-in customer. */
export const guardUser = (request: Request, handler: (user: User, body: Record<string, unknown>) => Promise<Response>) =>
  guardJson(request, async (body) => {
    const user = await getUser();
    return user ? handler(user, body) : fail(401, 'Log in to continue.');
  });
