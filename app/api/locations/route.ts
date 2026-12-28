import { guard } from '@/lib/http';
import { getCities } from '@/lib/locations';

export const dynamic = 'force-dynamic';

/** Every city and locality BiteBee covers, for the location picker. The same for everyone. */
export const GET = () => guard(async () => Response.json({ cities: await getCities() }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600' } }));
