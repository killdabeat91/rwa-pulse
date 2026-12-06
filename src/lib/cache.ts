interface CacheEntry<T> {
  value: T;
  createdAt: number;
  expiresAt: number;
}

export interface CacheLookupResult<T> {
  hit: boolean;
  value: T | null;
  ageSeconds: number;
  ttlRemainingSeconds: number;
}

const MAX_CACHE_ENTRIES = 100;

class InMemoryTtlCache {
  private store = new Map<string, CacheEntry<unknown>>();

  get<T>(key: string): CacheLookupResult<T> {
    const entry = this.store.get(key);
    const now = Date.now();

    if (!entry) {
      return { hit: false, value: null, ageSeconds: 0, ttlRemainingSeconds: 0 };
    }

    if (now >= entry.expiresAt) {
      this.store.delete(key);
      return { hit: false, value: null, ageSeconds: 0, ttlRemainingSeconds: 0 };
    }

    return {
      hit: true,
      value: entry.value as T,
      ageSeconds: Math.max(0, Math.round((now - entry.createdAt) / 1000)),
      ttlRemainingSeconds: Math.max(
        0,
        Math.round((entry.expiresAt - now) / 1000)
      ),
    };
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    const now = Date.now();
    if (this.store.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    this.store.set(key, {
      value,
      createdAt: now,
      expiresAt: now + ttlSeconds * 1000,
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

// Persist cache across Next.js hot reloads in development
const globalForCache = globalThis as unknown as {
  __rwaPulseCache?: InMemoryTtlCache;
};

export const serverCache =
  globalForCache.__rwaPulseCache ?? new InMemoryTtlCache();

if (process.env.NODE_ENV !== "production") {
  globalForCache.__rwaPulseCache = serverCache;
}
