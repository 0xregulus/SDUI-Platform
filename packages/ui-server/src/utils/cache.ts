type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export class TTLCache<TValue> {
  private store = new Map<string, CacheEntry<TValue>>();

  constructor(private readonly ttlMs: number) {}

  get(key: string): TValue | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: TValue) {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}
