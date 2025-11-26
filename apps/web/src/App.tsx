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
import "./styles.css";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Pill,
  Stat,
  Textarea,
  Toggle
} from "./ui";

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
  const bindingKeys = Object.keys(bindingStatus);
  const errorBindings = bindingKeys.filter((key) => bindingStatus[key] === "error").length;
  const loadingBindings = bindingKeys.filter((key) => bindingStatus[key] === "loading").length;

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="hero__eyebrow">Visual inspector</p>
          <h1>Server-driven UI cockpit</h1>
          <p className="hero__copy">
            Server-Driven UI Platform that generates UI layouts on the server using a Screen Definition DSL.
          </p>
          <div className="hero__chips">
            <Badge className={usingServerSchema ? "badge--success" : "badge--ghost"}>
              {usingServerSchema ? "Live server schema" : "Local fallback"}
            </Badge>
            <Badge className={hasErrors ? "badge--warning" : "badge--muted"}>
              {hasErrors ? "Partial data (fallbacks applied)" : "Data bindings healthy"}
            </Badge>
            <Badge className="badge--ghost">
              {params.platform} · v{params.appVersion || "—"}
            </Badge>
          </div>
        </div>
        <div className="hero__stats">
          <Stat label="Screen" value={params.screenId || "home"} hint="ID currently loaded" />
          <Stat
            label="Bindings"
            value={bindingKeys.length}
            hint={`${bindingKeys.length - errorBindings - loadingBindings} healthy · ${loadingBindings} loading`}
          />
          <Stat label="Events" value={events.length} hint="Recent render & analytics events" />
        </div>
      </header>

      <div className="content-grid">
        <div className="stack">
          <Card>
            <CardHeader>
              <CardTitle>Inspector controls</CardTitle>
              <CardDescription>Adjust request context, experiments, and refresh the rendered schema.</CardDescription>
            </CardHeader>
            <CardContent className="stack">
              <div className="form-grid">
                <div>
                  <Label htmlFor="screenId">Screen ID</Label>
                  <Input
                    id="screenId"
                    value={params.screenId}
                    onChange={(e) => setParams((prev) => ({ ...prev, screenId: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="platform">Platform</Label>
                  <Input
                    id="platform"
                    value={params.platform}
                    onChange={(e) => setParams((prev) => ({ ...prev, platform: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="appVersion">App version</Label>
                  <Input
                    id="appVersion"
                    value={params.appVersion}
                    onChange={(e) => setParams((prev) => ({ ...prev, appVersion: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    value={params.country}
                    placeholder="e.g. US, BR"
                    onChange={(e) => setParams((prev) => ({ ...prev, country: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="segment">Segment</Label>
                  <Input
                    id="segment"
                    value={params.segment}
                    placeholder="e.g. beta_users"
                    onChange={(e) => setParams((prev) => ({ ...prev, segment: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="exp_home_hero">exp_home_hero</Label>
                  <Input
                    id="exp_home_hero"
                    value={params.exp_home_hero}
                    onChange={(e) => setParams((prev) => ({ ...prev, exp_home_hero: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="home_list_layout">home_list_layout</Label>
                  <Input
                    id="home_list_layout"
                    value={params.home_list_layout}
                    onChange={(e) => setParams((prev) => ({ ...prev, home_list_layout: e.target.value }))}
                  />
                </div>
              </div>
              <div className="button-row">
                <Button onClick={() => loadSchema("server")} disabled={loading}>
                  {loading ? "Loading..." : "Fetch server schema"}
                </Button>
                <Button variant="outline" onClick={() => loadSchema("fallback")} disabled={loading}>
                  Use fallback definition
                </Button>
              </div>
              <div className="info-row">
                <Pill>{usingServerSchema ? "Server schema" : "Local definition"}</Pill>
                {loadingBindings > 0 && <Pill className="pill--warning">Resolving bindings…</Pill>}
                {hasErrors && <Pill className="pill--danger">Showing partial content</Pill>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data bindings</CardTitle>
              <CardDescription>Track loading state and failures for each binding key.</CardDescription>
            </CardHeader>
            <CardContent>
              {bindingKeys.length === 0 ? (
                <div className="empty">Bindings will appear after the first schema load.</div>
              ) : (
                <div className="bindings">
                  {Object.entries(bindingStatus).map(([key, status]) => (
                    <div key={key} className={`bindings__item${errors[key] ? " --error" : ""}`}>
                      <strong>{key}</strong> · {status}
                      {errors[key] ? ` (${errors[key]})` : null}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Events & analytics</CardTitle>
              <CardDescription>Recent renderer signals and optional forwarding to console.</CardDescription>
            </CardHeader>
            <CardContent className="stack">
              <Toggle
                checked={forwardAnalytics}
                onChange={(e) => setForwardAnalytics(e.target.checked)}
                label="Forward analytics events to console"
              />
              <div style={{ overflowX: "auto" }}>
                <table className="log-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.length === 0 ? (
                      <tr>
                        <td colSpan={2} className="muted">
                          Events will appear here.
                        </td>
                      </tr>
                    ) : (
                      [...events].reverse().slice(0, 30).map((event) => (
                        <tr key={event.id}>
                          <td className="muted">{new Date(event.ts).toLocaleTimeString()}</td>
                          <td>{event.message}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>CMS / Editor (mock)</CardTitle>
              <CardDescription>Validate or persist a schema payload to the mock local store.</CardDescription>
            </CardHeader>
            <CardContent className="stack">
              <Textarea
                value={editorJson}
                onChange={(e) => setEditorJson(e.target.value)}
                placeholder='Paste UISchema JSON here'
              />
              <div className="button-row">
                <Button onClick={() => validateAndPreview(editorJson)}>Validate & Preview</Button>
                <Button variant="outline" onClick={() => saveToCmsStore("draft")}>
                  Save draft
                </Button>
                <Button variant="ghost" onClick={() => saveToCmsStore("published")}>
                  Publish
                </Button>
              </div>
              {editorStatus && <div className="muted-strong">{editorStatus}</div>}
              {cmsStoreMessage && <div className="muted-strong">{cmsStoreMessage}</div>}
            </CardContent>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <CardHeader>
              <CardTitle>Rendered preview</CardTitle>
              <CardDescription>Live view of the schema rendered via @sdui/ui-web.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="preview-surface">{rendered ?? <div className="muted">No schema loaded yet.</div>}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Schema JSON</CardTitle>
              <CardDescription>Raw payload and experiments attached to the rendered screen.</CardDescription>
            </CardHeader>
            <CardContent className="stack">
              {schema?.experiments && (
                <div className="chip">
                  Experiments
                  <span className="muted">{JSON.stringify(schema.experiments)}</span>
                </div>
              )}
              <pre className="json-viewer">{schema ? JSON.stringify(schema, null, 2) : "No schema loaded yet."}</pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
