import React from "react";
import { renderSchema, resolveDataBindings } from "@sdui/ui-web";
import { buildScreenFromDefinition, homeScreenDefinition } from "@sdui/ui-server";
import {
  ConfigCapabilitiesService,
  ConfigRolloutMatrixService,
  InMemoryExperimentsService,
  InMemoryFeatureFlagsService
} from "@sdui/ui-server";
import { UserContext, validateUISchema } from "@sdui/ui-schema";

type BindingState = Record<string, "loading" | "loaded" | "error">;
type InspectorEvent = { id: string; ts: number; message: string };

const SERVER_BASE = (import.meta as any).env?.VITE_UI_SERVER_URL ?? "http://localhost:3001";

type InspectorParams = {
  screenId: string;
  platform: string;
  appVersion: string;
  country: string;
  segment: string;
  exp_home_hero?: string;
  home_list_layout?: string;
};

function makeContext(params: InspectorParams): UserContext {
  return {
    platform: params.platform || "web",
    appVersion: params.appVersion || "1.0.0",
    locale: navigator.language,
    country: params.country || undefined,
    segment: params.segment || undefined
  };
}

async function fetchServerSchema(params: InspectorParams, timeoutMs = 2000): Promise<any> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const res = await fetch(`${SERVER_BASE}/ui/${params.screenId}`, {
    headers: {
      "x-platform": params.platform || "web",
      "x-app-version": params.appVersion || "1.0.0",
      "accept-language": navigator.language,
      ...(params.country ? { "x-country": params.country } : {}),
      ...(params.segment ? { "x-segment": params.segment } : {}),
      "x-shadow-mode": "shadow"
    },
    signal: controller.signal
  });
  clearTimeout(timeout);
  if (!res.ok) throw new Error(`Server schema fetch failed: ${res.status}`);
  return res.json();
}

function useInspectorLogs() {
  const [events, setEvents] = React.useState<InspectorEvent[]>([]);
  const [forwardAnalytics, setForwardAnalytics] = React.useState(false);
  const push = React.useCallback(
    (message: string) => {
      const entry: InspectorEvent = { id: `${Date.now()}-${Math.random()}`, ts: Date.now(), message };
      setEvents((prev) => [...prev.slice(-199), entry]);
      if (forwardAnalytics) {
        // eslint-disable-next-line no-console
        console.info("[inspector]", message);
      }
    },
    [forwardAnalytics]
  );
  return { events, push, forwardAnalytics, setForwardAnalytics };
}

export function App() {
  const [schema, setSchema] = React.useState<any>(null);
  const [resolvedData, setResolvedData] = React.useState<Record<string, unknown>>({});
  const [loading, setLoading] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [bindingStatus, setBindingStatus] = React.useState<BindingState>({});
  const [usingServerSchema, setUsingServerSchema] = React.useState(false);
  const [rendered, setRendered] = React.useState<React.ReactNode>(null);
  const [params, setParams] = React.useState<InspectorParams>({
    screenId: new URLSearchParams(window.location.search).get("screenId") ?? "home",
    platform: "web",
    appVersion: "2.0.0",
    country: "",
    segment: "",
    exp_home_hero: "A",
    home_list_layout: "v1"
  });
  const { events, push, forwardAnalytics, setForwardAnalytics } = useInspectorLogs();
  const [editorJson, setEditorJson] = React.useState<string>(() => {
    try {
      return localStorage.getItem("cms_editor_json") ?? "";
    } catch {
      return "";
    }
  });
  const [editorStatus, setEditorStatus] = React.useState<string>("");
  const [cmsStoreMessage, setCmsStoreMessage] = React.useState<string>("");

  const mockDataByEndpoint = React.useMemo(
    () => ({
      "/api/transactions/recent": {
        items: [
          { id: "txn-1", title: "Groceries", subtitle: "Today · Market Lane", amount: "-$54.20", direction: "out" },
          { id: "txn-2", title: "Salary", subtitle: "Yesterday · ACME Corp", amount: "+$2,400.00", direction: "in", badge: "New" },
          { id: "txn-3", title: "Coffee", subtitle: "Yesterday · Blue Bottle", amount: "-$4.80", direction: "out" }
        ]
      },
      "/api/transactions/recent_v2": {
        items: [
          { id: "txn-4", title: "Electric bill", subtitle: "Aug 2", amount: "-$112.00", direction: "out" },
          { id: "txn-5", title: "Refund", subtitle: "Aug 1", amount: "+$45.00", direction: "in" }
        ]
      },
      "/api/transactions/recent_br": {
        items: [
          { id: "txn-6", title: "Restaurante", subtitle: "Hoje · São Paulo", amount: "-R$120,00", direction: "out" }
        ]
      },
      "/api/profile/details": {
        name: "Jane Doe",
        email: "jane@example.com",
        loyaltyStatus: "Gold",
        nextTier: "Platinum"
      },
      "/api/profile/details-br": {
        name: "João Silva",
        email: "joao@example.com",
        loyaltyStatus: "Ouro",
        nextTier: "Platina"
      }
    }),
    []
  );

  const hydrate = React.useCallback(
    async (built: any, markServer: boolean) => {
      setSchema(built);
      setUsingServerSchema(markServer);
      const keys = Object.keys(built.dataBindings ?? {});
      setBindingStatus(keys.reduce<BindingState>((acc, key) => ({ ...acc, [key]: "loading" }), {}));

      const { data, errors: errs } = await resolveDataBindings(
        built,
        async (config) => mockDataByEndpoint[config.endpoint] ?? { items: [] },
        { retries: 2, timeoutMs: 1500 }
      );

      const resolvedWithFallback: Record<string, unknown> = { ...data };
      Object.entries(errs).forEach(([key, message]) => {
        resolvedWithFallback[key] = { error: message, items: [] };
      });
      Object.entries(built.dataBindings ?? {}).forEach(([key, config]) => {
        if (resolvedWithFallback[key] !== undefined) return;
        const fallback = mockDataByEndpoint[config.endpoint];
        if (fallback !== undefined) {
          resolvedWithFallback[key] = fallback;
        }
      });

      setResolvedData(resolvedWithFallback);
      setErrors(errs);
      setBindingStatus((prev) => ({
        ...prev,
        ...Object.fromEntries(Object.keys(resolvedWithFallback).map((key) => [key, "loaded"] as const)),
        ...Object.fromEntries(Object.keys(errs).map((key) => [key, "error"] as const))
      }));
      if (built.experiments) {
        push(`experiments ${JSON.stringify(built.experiments)}`);
      }
      const element = renderSchema(built, {
        data: resolvedWithFallback,
        metrics: {
          onUnsupported: (type) => push(`unsupported_component ${type}`),
          onMissingBinding: (key) => push(`missing_binding ${key}`),
          onRenderComplete: (data) => push(`render_complete unsupported=${data.unsupportedCount}`)
        }
      });
      setRendered(element);
    },
    [mockDataByEndpoint, push]
  );

  const loadSchema = React.useCallback(
    async (source: "server" | "fallback") => {
      setLoading(true);
      try {
        const ctx = makeContext(params);
        const built =
          source === "server"
            ? await fetchServerSchema(params, 1500)
            : await buildScreenFromDefinition(homeScreenDefinition, ctx, {
                featureFlags: new InMemoryFeatureFlagsService({ flag_home_quick_actions: true }),
                experiments: new InMemoryExperimentsService({
                  exp_home_hero: params.exp_home_hero ?? "A",
                  home_list_layout: params.home_list_layout ?? "v1"
                }),
                rollouts: new ConfigRolloutMatrixService(),
                capabilities: new ConfigCapabilitiesService()
              });
        await hydrate(built, source === "server");
        push(`${source} schema loaded (${params.screenId})`);
      } catch (error) {
        push(`schema_load_failed [${source}] ${String((error as Error).message)}`);
        if (source === "server") {
          // fallback to local definition if server fails
          const ctx = makeContext(params);
          const built = await buildScreenFromDefinition(homeScreenDefinition, ctx, {
            featureFlags: new InMemoryFeatureFlagsService({ flag_home_quick_actions: true }),
            experiments: new InMemoryExperimentsService({
              exp_home_hero: params.exp_home_hero ?? "A",
              home_list_layout: params.home_list_layout ?? "v1"
            }),
            rollouts: new ConfigRolloutMatrixService(),
            capabilities: new ConfigCapabilitiesService()
          });
          await hydrate(built, false);
        }
      } finally {
        setLoading(false);
      }
    },
    [hydrate, params, push]
  );

  React.useEffect(() => {
    loadSchema("server");
  }, [loadSchema]);

  const validateAndPreview = React.useCallback(
    async (raw: string) => {
      try {
        const parsed = JSON.parse(raw);
        const validation = validateUISchema(parsed);
        if (!validation.valid) {
          setEditorStatus(`Schema invalid: ${validation.errors?.[0]?.message ?? "unknown error"}`);
          return;
        }
        await hydrate(parsed, false);
        setEditorStatus("Schema validated and loaded for preview");
        push("cms_preview_loaded");
      } catch (error) {
        setEditorStatus(`Parse error: ${(error as Error).message}`);
      }
    },
    [hydrate, push]
  );

  const saveToCmsStore = React.useCallback(
    (status: "draft" | "published") => {
      try {
        const record = { status, savedAt: new Date().toISOString(), payload: editorJson };
        localStorage.setItem(`cms_${status}_schema`, JSON.stringify(record));
        localStorage.setItem("cms_editor_json", editorJson);
        setCmsStoreMessage(`${status === "draft" ? "Draft" : "Published"} saved at ${record.savedAt}`);
        push(`cms_${status}_saved`);
      } catch {
        setCmsStoreMessage("Unable to save to mock store (localStorage unavailable)");
      }
    },
    [editorJson, push]
  );

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 16, padding: 16, fontFamily: "Inter, sans-serif" }}>
      <div style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 12, background: "#f8fafc" }}>
        <h3 style={{ marginTop: 0 }}>Visual Inspector</h3>
        <label style={{ display: "block", marginBottom: 8 }}>
          Screen ID
          <input
            value={params.screenId}
            onChange={(e) => setParams((prev) => ({ ...prev, screenId: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <label style={{ display: "block", marginBottom: 8 }}>
          Platform
          <input
            value={params.platform}
            onChange={(e) => setParams((prev) => ({ ...prev, platform: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <label style={{ display: "block", marginBottom: 8 }}>
          App version
          <input
            value={params.appVersion}
            onChange={(e) => setParams((prev) => ({ ...prev, appVersion: e.target.value }))}
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <label style={{ display: "block", marginBottom: 8 }}>
          Country
          <input
            value={params.country}
            onChange={(e) => setParams((prev) => ({ ...prev, country: e.target.value }))}
            placeholder="e.g. US, BR"
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <label style={{ display: "block", marginBottom: 12 }}>
          Segment
          <input
            value={params.segment}
            onChange={(e) => setParams((prev) => ({ ...prev, segment: e.target.value }))}
            placeholder="e.g. beta_users"
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
          <label style={{ display: "block" }}>
            exp_home_hero
            <input
              value={params.exp_home_hero}
              onChange={(e) => setParams((prev) => ({ ...prev, exp_home_hero: e.target.value }))}
              style={{ width: "100%", padding: 8, marginTop: 4 }}
            />
          </label>
          <label style={{ display: "block" }}>
            home_list_layout
            <input
              value={params.home_list_layout}
              onChange={(e) => setParams((prev) => ({ ...prev, home_list_layout: e.target.value }))}
              style={{ width: "100%", padding: 8, marginTop: 4 }}
            />
          </label>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <button onClick={() => loadSchema("server")} style={{ flex: 1, padding: 10 }} disabled={loading}>
            {loading ? "Loading..." : "Fetch server"}
          </button>
          <button onClick={() => loadSchema("fallback")} style={{ flex: 1, padding: 10 }} disabled={loading}>
            Use fallback
          </button>
        </div>
        <div style={{ fontSize: 12, color: "#334155", marginBottom: 12 }}>
          Status: {usingServerSchema ? "Server schema" : "Local definition"}
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, marginBottom: 12 }}>
          <input type="checkbox" checked={forwardAnalytics} onChange={(e) => setForwardAnalytics(e.target.checked)} />
          Forward analytics events to console
        </label>
        {Object.keys(bindingStatus).length > 0 && (
          <div style={{ fontSize: 12, color: "#0f172a", marginBottom: 12 }}>
            <strong>Data bindings</strong>
            <ul style={{ paddingLeft: 18, margin: "6px 0" }}>
              {Object.entries(bindingStatus).map(([key, status]) => (
                <li key={key}>
                  {key}: {status}
                  {errors[key] ? ` (${errors[key]})` : null}
                </li>
              ))}
            </ul>
          </div>
        )}
        {hasErrors && <div style={{ color: "#b91c1c", fontSize: 12 }}>Some data failed to load; showing partial content.</div>}
        <div style={{ marginTop: 16 }}>
          <strong>Event log</strong>
          <table style={{ width: "100%", fontSize: 11, borderCollapse: "collapse", marginTop: 6 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: "4px 6px", borderBottom: "1px solid #e2e8f0" }}>Time</th>
                <th style={{ textAlign: "left", padding: "4px 6px", borderBottom: "1px solid #e2e8f0" }}>Message</th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr>
                  <td colSpan={2} style={{ padding: 6, color: "#64748b" }}>
                    Events will appear here.
                  </td>
                </tr>
              ) : (
                [...events].reverse().slice(0, 30).map((event) => (
                  <tr key={event.id}>
                    <td style={{ padding: "4px 6px", color: "#475569" }}>{new Date(event.ts).toLocaleTimeString()}</td>
                    <td style={{ padding: "4px 6px", color: "#0f172a" }}>{event.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 16 }}>
          <strong>CMS / Editor (mock)</strong>
          <textarea
            value={editorJson}
            onChange={(e) => setEditorJson(e.target.value)}
            placeholder='Paste UISchema JSON here'
            style={{ width: "100%", minHeight: 120, marginTop: 6, padding: 8, fontFamily: "monospace", fontSize: 12 }}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            <button onClick={() => validateAndPreview(editorJson)} style={{ flex: 1, padding: 8 }}>
              Validate & Preview
            </button>
            <button onClick={() => saveToCmsStore("draft")} style={{ flex: 1, padding: 8 }}>
              Save draft
            </button>
            <button onClick={() => saveToCmsStore("published")} style={{ flex: 1, padding: 8 }}>
              Publish
            </button>
          </div>
          {editorStatus && <div style={{ fontSize: 12, color: "#0f172a", marginTop: 6 }}>{editorStatus}</div>}
          {cmsStoreMessage && <div style={{ fontSize: 12, color: "#0f172a", marginTop: 2 }}>{cmsStoreMessage}</div>}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 12 }}>
        <div style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 12 }}>
          <h4 style={{ marginTop: 0 }}>Rendered preview</h4>
          {rendered ?? <div style={{ color: "#475569" }}>No schema loaded yet.</div>}
        </div>
        <div style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 12, background: "#f8fafc" }}>
          <h4 style={{ marginTop: 0 }}>Schema JSON</h4>
          {schema?.experiments && (
            <div style={{ marginBottom: 8 }}>
              <strong>Experiments</strong>
              <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 12, margin: "6px 0", background: "#eef2f7", padding: 6, borderRadius: 6 }}>
                {JSON.stringify(schema.experiments, null, 2)}
              </pre>
            </div>
          )}
          <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 12, margin: 0, maxHeight: "70vh", overflow: "auto" }}>
            {schema ? JSON.stringify(schema, null, 2) : "No schema loaded yet."}
          </pre>
        </div>
      </div>
    </div>
  );
}
