/**
 * Fresh quotes from ZenQuotes (https://zenquotes.io), a free API with no key.
 * Their terms ask for attribution, which the Lift screen shows. Falls back to null
 * when offline or slow so the caller can use a built-in line instead.
 */
export type OnlineQuote = { text: string; author: string };

export function parseZenQuotes(data: unknown): OnlineQuote | null {
  if (!Array.isArray(data) || data.length === 0) return null;
  const first = data[0] as { q?: unknown; a?: unknown };
  if (typeof first.q !== 'string' || !first.q.trim()) return null;
  // ZenQuotes returns this text when its rate limit is hit.
  if (/too many requests/i.test(first.q)) return null;
  return { text: first.q.trim(), author: typeof first.a === 'string' ? first.a.trim() : '' };
}

export async function fetchOnlineQuote(timeoutMs = 5000): Promise<OnlineQuote | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('https://zenquotes.io/api/random', { signal: controller.signal });
    if (!res.ok) return null;
    return parseZenQuotes(await res.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
