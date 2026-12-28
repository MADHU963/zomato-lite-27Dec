import { cookies } from 'next/headers';
import { cache } from 'react';
import { parsePlace, PLACE_COOKIE } from './places.ts';

/** Where the customer wants delivery. Kept in a cookie so pages arrive with the right distances. */
export const getPlace = cache(async () => parsePlace((await cookies()).get(PLACE_COOKIE)?.value));
