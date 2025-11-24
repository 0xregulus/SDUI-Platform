import { UserContext } from "@sdui/ui-schema";
import { TTLCache } from "../utils/cache";

export interface FeatureFlagsService {
  getFlag(name: string, context: UserContext): Promise<boolean>;
}

export class InMemoryFeatureFlagsService implements FeatureFlagsService {
  constructor(private readonly defaults: Record<string, boolean> = {}) {}

  async getFlag(name: string): Promise<boolean> {
    return this.defaults[name] ?? false;
  }
}

export interface HttpFeatureFlagsOptions {
  baseUrl: string;
  apiKey?: string;
  timeoutMs?: number;
  cacheTtlMs?: number;
}

export class HttpFeatureFlagsService implements FeatureFlagsService {
  private readonly timeoutMs: number;
  private readonly cache?: TTLCache<boolean>;

  constructor(private readonly options: HttpFeatureFlagsOptions) {
    this.timeoutMs = options.timeoutMs ?? 100;
    this.cache = options.cacheTtlMs ? new TTLCache<boolean>(options.cacheTtlMs) : undefined;
  }

  async getFlag(name: string, context: UserContext): Promise<boolean> {
    const cacheKey = `${name}:${context.userId ?? "anon"}:${context.platform}:${context.country ?? "na"}`;
    const cached = this.cache?.get(cacheKey);
    if (cached !== undefined) return cached;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const url = new URL(`/flags/${name}`, this.options.baseUrl);
      url.searchParams.set("platform", context.platform);
      url.searchParams.set("country", context.country ?? "");
      url.searchParams.set("segment", context.segment ?? "");
      url.searchParams.set("appVersion", context.appVersion);
      const res = await fetch(url, {
        headers: this.options.apiKey ? { Authorization: `Bearer ${this.options.apiKey}` } : undefined,
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`Flag fetch failed: ${res.status}`);
      const data = (await res.json()) as { value: boolean };
      if (this.cache) this.cache.set(cacheKey, data.value);
      return data.value;
    } finally {
      clearTimeout(timeout);
    }
  }
}
