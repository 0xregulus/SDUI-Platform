import React from "react";
import { UIComponentNode, UISchema } from "@sdui/ui-schema";
import { AnalyticsClient } from "./analytics";
import { componentRegistryWeb, WebComponentRegistry } from "./componentRegistryWeb";
import { UIDatapointConfig } from "@sdui/ui-schema";

export interface UiRendererWebOptions {
  analytics?: AnalyticsClient;
  metrics?: {
    onUnsupported?: (type: string) => void;
    onRenderComplete?: (data: { unsupportedCount: number; missingBindings?: string[] }) => void;
    onMissingBinding?: (source: string) => void;
  };
  registry?: WebComponentRegistry;
  data?: Record<string, unknown>;
}

export function renderSchema(schema: UISchema, options: UiRendererWebOptions = {}) {
  const registry = options.registry ?? componentRegistryWeb;
  const unsupported: string[] = [];
  const missingBindings = findMissingBindings(schema);
  missingBindings.forEach((key) => options.metrics?.onMissingBinding?.(key));
  trackImpression(schema.layout, schema, options.analytics, new Set());
  const node = renderNode(
    schema.layout,
    registry,
    options.metrics,
    unsupported,
    options.data ?? {},
    schema,
    options.analytics
  );
  options.metrics?.onRenderComplete?.({ unsupportedCount: unsupported.length, missingBindings });
  return node;
}

export type DataFetcher = (config: UIDatapointConfig) => Promise<unknown>;

export async function resolveDataBindings(
  schema: UISchema,
  fetcher: DataFetcher = defaultDataFetcher,
  options: { retries?: number; timeoutMs?: number } = {}
): Promise<{ data: Record<string, unknown>; errors: Record<string, string> }> {
  const data: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  const retries = options.retries ?? 1;
  const timeoutMs = options.timeoutMs ?? 2000;

  await Promise.all(
    Object.entries(schema.dataBindings ?? {}).map(async ([key, config]) => {
      try {
        data[key] = await withRetry(() => fetcher({ ...config, timeoutMs }), retries);
      } catch (error) {
        errors[key] = (error as Error).message;
      }
    })
  );

  return { data, errors };
}

async function defaultDataFetcher(config: UIDatapointConfig & { timeoutMs?: number }): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs ?? 2000);
  const res = await fetch(config.endpoint, {
    method: config.method ?? "GET",
    headers: config.headers,
    body: config.method === "POST" ? JSON.stringify(config.params ?? {}) : undefined,
    signal: controller.signal
  });
  clearTimeout(timeout);
  if (!res.ok) throw new Error(`Data fetch failed: ${res.status}`);
  return res.json();
}

async function withRetry<T>(fn: () => Promise<T>, retries: number): Promise<T> {
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (error) {
      attempt += 1;
      if (attempt > retries) throw error;
    }
  }
}

function trackImpression(
  node: UIComponentNode,
  schema: UISchema,
  analytics: AnalyticsClient | undefined,
  seen: Set<string>
) {
  if (!analytics) return;
  const componentId = node.id ?? node.type;
  if (seen.has(componentId)) return;
  seen.add(componentId);
  analytics.track({
    name: "component_impression",
    screenId: schema.screenId,
    trackingId: schema.trackingId,
    experiments: schema.experiments,
    componentId
  });
  node.children?.forEach((child) => trackImpression(child, schema, analytics, seen));
}

function renderNode(
  node: UIComponentNode,
  registry: WebComponentRegistry,
  metrics: UiRendererWebOptions["metrics"],
  unsupported: string[],
  data: Record<string, unknown>,
  schema: UISchema,
  analytics: AnalyticsClient | undefined
): any {
  const impl = registry[node.type];
  const children = node.children?.map((child, index) => {
    const rendered = renderNode(child, registry, metrics, unsupported, data, schema, analytics);
    const key = child.id ?? `${child.type}-${index}`;
    if (React.isValidElement(rendered)) {
      return React.cloneElement(rendered, { key });
    }
    if (typeof rendered === "object" && rendered !== null) {
      return { ...rendered, key };
    }
    return rendered;
  });
  const boundData = node.data?.source ? data[node.data.source] : undefined;
  const props = {
    ...(node.props ?? {}),
    data: boundData,
    analytics,
    schema,
    componentId: node.id ?? node.type
  };
  if (!impl) {
    metrics?.onUnsupported?.(node.type);
    unsupported.push(node.type);
    return { component: "Unsupported", type: node.type, props, children };
  }
  return impl({ ...props, children });
}

function findMissingBindings(schema: UISchema): string[] {
  const used = new Set<string>();
  const walk = (node: UIComponentNode) => {
    const source = node.data?.source;
    if (source) used.add(source);
    node.children?.forEach(walk);
  };
  walk(schema.layout);
  const bindings = Object.keys(schema.dataBindings ?? {});
  return bindings.filter((key) => !used.has(key));
}
