type CacheEntry = {
  value: unknown;
  expiresAt: number;
  staleAt: number;
};

const store = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

const DEFAULT_TTL_MS = 30_000;
const DEFAULT_STALE_MS = 120_000;

export function cacheKey(path: string, token?: string | null) {
  return `${token || "anon"}:${path}`;
}

export function getCached<T>(key: string): { value: T; fresh: boolean } | null {
  const entry = store.get(key);
  if (!entry) return null;
  const now = Date.now();
  if (now > entry.staleAt) {
    store.delete(key);
    return null;
  }
  return { value: entry.value as T, fresh: now <= entry.expiresAt };
}

export function setCached(key: string, value: unknown, ttlMs = DEFAULT_TTL_MS, staleMs = DEFAULT_STALE_MS) {
  const now = Date.now();
  store.set(key, {
    value,
    expiresAt: now + ttlMs,
    staleAt: now + Math.max(ttlMs, staleMs),
  });
}

export function invalidateCache(match?: string | RegExp) {
  if (!match) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    const hit = typeof match === "string" ? key.includes(match) : match.test(key);
    if (hit) store.delete(key);
  }
}

export async function cachedFetch<T>(
  key: string,
  loader: () => Promise<T>,
  options?: { ttlMs?: number; staleMs?: number; force?: boolean },
): Promise<T> {
  if (!options?.force) {
    const hit = getCached<T>(key);
    if (hit?.fresh) return hit.value;
    if (hit && !hit.fresh) {
      // Stale-while-revalidate: return stale, refresh in background.
      if (!inflight.has(key)) {
        const refresh = loader()
          .then((value) => {
            setCached(key, value, options?.ttlMs, options?.staleMs);
            return value;
          })
          .finally(() => inflight.delete(key));
        inflight.set(key, refresh);
      }
      return hit.value;
    }
  }

  const existing = inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const request = loader()
    .then((value) => {
      setCached(key, value, options?.ttlMs, options?.staleMs);
      return value;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, request);
  return request;
}
