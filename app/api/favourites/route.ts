import { guardUser } from '@/lib/api';
import { db } from '@/lib/db';
import { fail } from '@/lib/http';

export const POST = (request: Request) =>
  guardUser(request, async (user, b) => {
    if (!Number.isInteger(b.restaurantId) || typeof b.saved !== 'boolean') return fail(400, 'Send restaurantId and saved.');
    await db().query(
      b.saved
        ? 'insert into user_favourites (user_id, restaurant_id) select $1, id from restaurants where id = $2 and listed on conflict do nothing'
        : 'delete from user_favourites where user_id = $1 and restaurant_id = $2',
      [user.id, b.restaurantId],
    );
    return Response.json({ saved: b.saved });
  });
