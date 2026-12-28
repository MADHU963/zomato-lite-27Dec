const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
/** Every word must match the start of some word, ignoring accents and a plural "s". */
export function matches(query: string, ...fields: (string | null | undefined)[]) {
  const words = plain(fields.filter(Boolean).join(' ')).split(/[^a-z0-9]+/);
  return plain(query).split(/[^a-z0-9]+/).filter(Boolean).every((q) => words.some((w) => w.startsWith(q) || (q.length > 3 && w.startsWith(q.replace(/s$/, '')))));
}
