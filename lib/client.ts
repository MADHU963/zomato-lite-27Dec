/** Calls the app's own API. Never throws: a lost connection comes back as an error to show. */
export async function send<T = Record<string, unknown>>(url: string, body?: unknown, method = 'POST') {
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'DELETE' ? undefined : JSON.stringify(body ?? {}),
      signal: AbortSignal.timeout(30_000),
    });
    const data = response.status === 204 ? {} : await response.json().catch(() => null);
    if (response.ok && data) return { ok: true as const, status: response.status, data: data as T };
    return { ok: false as const, status: response.status, error: (data?.error as string) ?? 'Something went wrong on our side. Please try again.', fields: (data?.fields ?? {}) as Record<string, string>, wait: data?.wait as number | undefined, data: data as Record<string, unknown> | null };
  } catch {
    return { ok: false as const, status: 0, error: 'We couldn’t reach BiteBee. Check your connection and try again.', fields: {} as Record<string, string>, wait: undefined, data: null };
  }
}

/** Only ever returns a path on this site. */
export const safeNext = (next: string | null | undefined) => (next && /^\/(?![/\\])/.test(next) ? next : '/');
