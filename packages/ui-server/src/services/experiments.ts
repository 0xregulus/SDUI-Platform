import { UserContext } from "@sdui/ui-schema";
import { TTLCache } from "../utils/cache";

export interface ExperimentsService {
  getVariant(name: string, defaultVariant: string, context: UserContext): Promise<string>;
}

export class InMemoryExperimentsService implements ExperimentsService {
  constructor(private readonly defaults: Record<string, string> = {}) {}

  async getVariant(name: string, defaultVariant: string): Promise<string> {
    return this.defaults[name] ?? defaultVariant;
  }
}

export interface HttpExperimentsOptions {
  baseUrl: string;
  apiKey?: string;
  timeoutMs?: number;
  cacheTtlMs?: number;
  onAssignment?: (data: { name: string; variant: string; context: UserContext }) => void;
}

export class HttpExperimentsService implements ExperimentsService {
  private readonly timeoutMs: number;
  private readonly cache?: TTLCache<string>;

  constructor(private readonly options: HttpExperimentsOptions) {
    this.timeoutMs = options.timeoutMs ?? 100;
    this.cache = options.cacheTtlMs ? new TTLCache<string>(options.cacheTtlMs) : undefined;
  }

  async getVariant(name: string, defaultVariant: string, context: UserContext): Promise<string> {
    const cacheKey = `${name}:${context.userId ?? "anon"}:${context.platform}:${context.country ?? "na"}`;
    const cached = this.cache?.get(cacheKey);
    if (cached !== undefined) return cached;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const url = new URL(`/experiments/${name}`, this.options.baseUrl);
      url.searchParams.set("platform", context.platform);
      url.searchParams.set("country", context.country ?? "");
      url.searchParams.set("segment", context.segment ?? "");
      url.searchParams.set("appVersion", context.appVersion);
      const res = await fetch(url, {
        headers: this.options.apiKey ? { Authorization: `Bearer ${this.options.apiKey}` } : undefined,
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`Experiment fetch failed: ${res.status}`);
      const data = (await res.json()) as { variant: string };
      const variant = data.variant ?? defaultVariant;
      this.options.onAssignment?.({ name, variant, context });
      if (this.cache) this.cache.set(cacheKey, variant);
      return variant;
    } finally {
      clearTimeout(timeout);
    }
  }
}
