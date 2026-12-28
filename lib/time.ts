/** Restaurant hours and weekend offers follow India time wherever the server runs. */
const IST = 5.5 * 3600_000;

export function isOpenNow(opens: string, closes: string, now = new Date()) {
  if (opens === closes) return true;
  const t = new Date(now.getTime() + IST).toISOString().slice(11, 16);
  return opens < closes ? t >= opens && t < closes : t >= opens || t < closes;
}

export function isWeekend(now = new Date()) {
  return [0, 6].includes(new Date(now.getTime() + IST).getUTCDay());
}

const clock = (t: string) => {
  const [h = 0, m = 0] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
};
export const hoursLabel = (opens: string, closes: string) => (opens === closes ? 'Open 24 hours' : `${clock(opens)} – ${clock(closes)}`);

export function greeting(now = new Date()) {
  const h = new Date(now.getTime() + IST).getUTCHours();
  return h >= 5 && h < 12 ? 'Good morning!' : h >= 12 && h < 17 ? 'Good afternoon!' : h >= 17 ? 'Good evening!' : 'Up late?';
}

export const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export const dateOnly = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
export const timeOnly = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
