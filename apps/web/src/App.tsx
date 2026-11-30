import React from "react";
import { renderSchema, resolveDataBindings } from "@sdui/ui-web";
import {
  buildScreenFromDefinition,
  homeScreenDefinition,
  profileScreenDefinition,
  showcaseScreenDefinition
} from "@sdui/ui-server";
import {
  ConfigCapabilitiesService,
  ConfigRolloutMatrixService,
  InMemoryExperimentsService,
  InMemoryFeatureFlagsService,
  BuildScreenOptions
} from "@sdui/ui-server";
import { UserContext, UISchema, Platform } from "@sdui/ui-schema";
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

const SCREEN_OPTIONS = ["home", "profile", "showcase"];
const PLATFORM_OPTIONS = ["web", "ios", "android"];
const HERO_EXPERIMENT_OPTIONS = ["A", "B"];
const HOME_LIST_LAYOUT_OPTIONS = ["v1", "v2"];
const LOCAL_DEFINITIONS: Record<string, any> = {
  home: homeScreenDefinition,
  profile: profileScreenDefinition,
  showcase: showcaseScreenDefinition
};
type ActivePage = "inspector" | "manager";

function makeContext(params: InspectorParams): UserContext {
  return {
    platform: (params.platform as Platform) || "web",
    appVersion: params.appVersion || "1.0.0",
    locale: navigator.language,
    country: params.country || undefined,
    segment: params.segment || undefined
  };
}

function createServices(params: InspectorParams): Omit<BuildScreenOptions, "metrics" | "logger" | "fallbackComponent"> {
  return {
    featureFlags: new InMemoryFeatureFlagsService({
      flag_home_quick_actions: true,
      flag_profile_edit: true
    }),
    experiments: new InMemoryExperimentsService({
      exp_home_hero: params.exp_home_hero ?? "A",
      home_list_layout: params.home_list_layout ?? "v1"
    }),
    rollouts: new ConfigRolloutMatrixService(),
    capabilities: new ConfigCapabilitiesService()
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
      ...(params.segment ? { "x-user-segment": params.segment } : {}),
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
  const [schema, setSchema] = React.useState<UISchema | null>(null);
  const [resolvedData, setResolvedData] = React.useState<Record<string, unknown>>({});
  const [loading, setLoading] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [bindingStatus, setBindingStatus] = React.useState<BindingState>({});
  const [usingServerSchema, setUsingServerSchema] = React.useState(false);
  const [rendered, setRendered] = React.useState<React.ReactNode>(null);
  const [activePage, setActivePage] = React.useState<ActivePage>("inspector");
  const [params, setParams] = React.useState<InspectorParams>({
    screenId: new URLSearchParams(window.location.search).get("screenId") ?? "home",
    platform: "web",
    appVersion: "2.0.0",
    country: "",
    segment: "",
    exp_home_hero: "A",
    home_list_layout: "v1"
  });
  const [layoutScreen, setLayoutScreen] = React.useState<string>("home");
  const [layoutVersion, setLayoutVersion] = React.useState<string>("v1");
  const [layoutDraft, setLayoutDraft] = React.useState<string>('{\n  "type": "screen",\n  "props": {}\n}');
  const [layoutStatus, setLayoutStatus] = React.useState<string>("");
  const [experimentsList, setExperimentsList] = React.useState<
    { name: string; control: string; treatment: string; status: string; audience: string }[]
  >([
    { name: "exp_home_hero", control: "A", treatment: "B", status: "active", audience: "all" },
    { name: "home_list_layout", control: "v1", treatment: "v2", status: "ramp 25%", audience: "US" }
  ]);
  const [newExperiment, setNewExperiment] = React.useState({
    name: "exp_home_hero",
    control: "A",
    treatment: "B",
    audience: "all"
  });
  const [segmentsList, setSegmentsList] = React.useState<
    { name: string; country?: string; rule: string; users: number; status: string }[]
  >([
    { name: "beta_users", country: "US", rule: "appVersion >= 2.0.0", users: 2400, status: "active" },
    { name: "loyalty_gold", country: "BR", rule: "loyaltyStatus = Gold", users: 1200, status: "paused" }
  ]);
  const [newSegment, setNewSegment] = React.useState({
    name: "beta_users",
    country: "US",
    rule: "appVersion >= 2.0.0",
    status: "active"
  });
  const [managerMessage, setManagerMessage] = React.useState<string>("");
  const { events, push, forwardAnalytics, setForwardAnalytics } = useInspectorLogs();

  const mockDataByEndpoint: Record<string, any> = React.useMemo(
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

  const handleSaveLayout = React.useCallback(
    (publish: boolean) => {
      const ts = new Date().toLocaleTimeString();
      setLayoutStatus(`${publish ? "Published" : "Draft"} saved for ${layoutScreen} v${layoutVersion} at ${ts}`);
      setManagerMessage(`Layout ${publish ? "published" : "drafted"} for ${layoutScreen}`);
      push(`layout_${publish ? "publish" : "draft"}_${layoutScreen}`);
    },
    [layoutScreen, layoutVersion, push]
  );

  const handleCreateExperiment = React.useCallback(
    (status: string) => {
      const name = newExperiment.name.trim();
      if (!name) return;
      setExperimentsList((prev) => {
        const filtered = prev.filter((exp) => exp.name !== name);
        return [
          ...filtered,
          {
            name,
            control: newExperiment.control || "A",
            treatment: newExperiment.treatment || "B",
            audience: newExperiment.audience || "all",
            status
          }
        ];
      });
      setManagerMessage(`Experiment ${name} ${status}`);
      push(`experiment_${status}_${name}`);
    },
    [newExperiment, push]
  );

  const handleCreateSegment = React.useCallback(
    (status: string) => {
      const name = newSegment.name.trim();
      if (!name) return;
      setSegmentsList((prev) => {
        const filtered = prev.filter((seg) => seg.name !== name);
        return [
          ...filtered,
          {
            name,
            country: newSegment.country || undefined,
            rule: newSegment.rule || "true",
            users: Math.max(100, Math.floor(Math.random() * 5000)),
            status
          }
        ];
      });
      setManagerMessage(`Segment ${name} ${status}`);
      push(`segment_${status}_${name}`);
    },
    [newSegment, push]
  );

  const hydrate = React.useCallback(
    async (built: any, markServer: boolean) => {
      setSchema(built);
      setUsingServerSchema(markServer);
      const keys = Object.keys(built.dataBindings ?? {});
      setBindingStatus(keys.reduce<BindingState>((acc, key) => ({ ...acc, [key]: "loading" }), {}));

      const { data, errors: errs } = await resolveDataBindings(
        built,
        async (config: any) => mockDataByEndpoint[config.endpoint] ?? { items: [] },
        { retries: 2, timeoutMs: 1500 }
      );

      const resolvedWithFallback: Record<string, unknown> = { ...data };
      Object.entries(errs).forEach(([key, message]) => {
        resolvedWithFallback[key] = { error: message, items: [] };
      });
      Object.entries(built.dataBindings ?? {}).forEach(([key, config]) => {
        if (resolvedWithFallback[key] !== undefined) return;
        const fallback = mockDataByEndpoint[(config as any).endpoint];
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
        const localDefinition = LOCAL_DEFINITIONS[params.screenId] ?? homeScreenDefinition;
        const built =
          source === "server"
            ? await fetchServerSchema(params, 1500)
            : await buildScreenFromDefinition(localDefinition, ctx, createServices(params));
        await hydrate(built, source === "server");
        push(`${source} schema loaded (${params.screenId})`);
      } catch (error) {
        push(`schema_load_failed [${source}] ${String((error as Error).message)}`);
        if (source === "server") {
          // fallback to local definition if server fails
          const ctx = makeContext(params);
          const localDefinition = LOCAL_DEFINITIONS[params.screenId] ?? homeScreenDefinition;
          const built = await buildScreenFromDefinition(localDefinition, ctx, createServices(params));
          await hydrate(built, false);
        }
      } finally {
        setLoading(false);
      }
    },
    [hydrate, params, push]
  );

  const autoLoadGuard = React.useRef(true);
  React.useEffect(() => {
    const delay = autoLoadGuard.current ? 0 : 250;
    const timer = setTimeout(() => {
      loadSchema("server");
    }, delay);
    autoLoadGuard.current = false;
    return () => clearTimeout(timer);
  }, [
    loadSchema,
    params.screenId,
    params.exp_home_hero,
    params.home_list_layout,
    params.platform,
    params.appVersion,
    params.country,
    params.segment
  ]);

  const hasErrors = Object.keys(errors).length > 0;
  const bindingKeys = Object.keys(bindingStatus);
  const errorBindings = bindingKeys.filter((key) => bindingStatus[key] === "error").length;
  const loadingBindings = bindingKeys.filter((key) => bindingStatus[key] === "loading").length;
  const heroTitle = activePage === "inspector" ? "Server-driven UI cockpit" : "UI management workspace";
  const heroCopy =
    activePage === "inspector"
      ? "Server-Driven UI Platform that generates UI layouts on the server using a Screen Definition DSL."
      : "Plan and edit layouts, experiments, and targeting segments from one workspace.";

  return (
    <div className="page">
      <div className="page-tabs">
        <button
          className={`tab ${activePage === "inspector" ? "tab--active" : ""}`}
          onClick={() => setActivePage("inspector")}
        >
          Inspector
        </button>
        <button className={`tab ${activePage === "manager" ? "tab--active" : ""}`} onClick={() => setActivePage("manager")}>
          UI Manager
        </button>
        {(managerMessage || layoutStatus) && <span className="tab-status">{managerMessage || layoutStatus}</span>}
      </div>
      <header className="hero">
        <div>
          <p className="hero__eyebrow">{activePage === "inspector" ? "Visual inspector" : "Design ops"}</p>
          <h1>{heroTitle}</h1>
          <p className="hero__copy">{heroCopy}</p>
          <div className="hero__chips">
            {activePage === "inspector" ? (
              <>
                <Badge className={usingServerSchema ? "badge--success" : "badge--ghost"}>
                  {usingServerSchema ? "Live server schema" : "Local fallback"}
                </Badge>
                <Badge className={hasErrors ? "badge--warning" : "badge--muted"}>
                  {hasErrors ? "Partial data (fallbacks applied)" : "Data bindings healthy"}
                </Badge>
                <Badge className="badge--ghost">
                  {params.platform} · v{params.appVersion || "—"}
                </Badge>
              </>
            ) : (
              <>
                <Badge className="badge--ghost">Layouts · {SCREEN_OPTIONS.length} screens</Badge>
                <Badge className="badge--muted">Experiments · {experimentsList.length}</Badge>
                <Badge className="badge--success">Segments · {segmentsList.length}</Badge>
              </>
            )}
          </div>
        </div>
        <div className="hero__stats">
          {activePage === "inspector" ? (
            <>
              <Stat label="Screen" value={params.screenId || "home"} hint="ID currently loaded" />
              <Stat
                label="Bindings"
                value={bindingKeys.length}
                hint={`${bindingKeys.length - errorBindings - loadingBindings} healthy · ${loadingBindings} loading`}
              />
              <Stat label="Events" value={events.length} hint="Recent render & analytics events" />
            </>
          ) : (
            <>
              <Stat label="Layouts" value={`${SCREEN_OPTIONS.length} screens`} hint={`Draft v${layoutVersion} · ${layoutScreen}`} />
              <Stat label="Experiments" value={experimentsList.length} hint="Active + planned" />
              <Stat label="Segments" value={segmentsList.length} hint="Targeted cohorts" />
            </>
          )}
        </div>
      </header>

      {activePage === "inspector" ? (
        <div className="split-layout">
          <section className="device-column">
            <div className="device-shell">
              <div className="device-status">
                <div>
                  <p className="muted">Screen</p>
                  <strong>{params.screenId || "home"}</strong>
                </div>
                <div className="device-status__right">
                  <span className={`dot dot--${usingServerSchema ? "accent" : "muted"}`} />
                  <span className="muted">{params.platform}</span>
                </div>
              </div>
              <div className="device-bezel">
                <div className="device-notch" aria-hidden />
                <div className="preview-surface">
                  {rendered ?? <div className="muted">No schema loaded yet.</div>}
                </div>
              </div>
              <div className="device-meta">
                <Pill>{usingServerSchema ? "Server schema" : "Local definition"}</Pill>
                <Pill>{params.platform} · v{params.appVersion || "—"}</Pill>
                {loadingBindings > 0 && <Pill className="pill--warning">Resolving bindings…</Pill>}
                {hasErrors && <Pill className="pill--danger">Showing partial content</Pill>}
              </div>
            </div>
          </section>

          <section className="control-column stack">
            <Card>
              <CardHeader>
                <CardTitle>Control panel</CardTitle>
                <CardDescription>
                  Change screens, tweak experiments, and refresh the rendered layout in the device preview.
                </CardDescription>
              </CardHeader>
              <CardContent className="stack">
                <div className="form-grid">
                  <div>
                    <Label htmlFor="screenId">Screen ID</Label>
                    <select
                      id="screenId"
                      className="input"
                      value={params.screenId}
                      onChange={(e) => setParams((prev) => ({ ...prev, screenId: e.target.value }))}
                    >
                      {SCREEN_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="platform">Platform</Label>
                    <select
                      id="platform"
                      className="input"
                      value={params.platform}
                      onChange={(e) => setParams((prev) => ({ ...prev, platform: e.target.value }))}
                    >
                      {PLATFORM_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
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
                    <select
                      id="exp_home_hero"
                      className="input"
                      value={params.exp_home_hero}
                      onChange={(e) => setParams((prev) => ({ ...prev, exp_home_hero: e.target.value }))}
                    >
                      {HERO_EXPERIMENT_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="home_list_layout">home_list_layout</Label>
                    <select
                      id="home_list_layout"
                      className="input"
                      value={params.home_list_layout}
                      onChange={(e) => setParams((prev) => ({ ...prev, home_list_layout: e.target.value }))}
                    >
                      {HOME_LIST_LAYOUT_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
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
              </CardContent>
            </Card>

            <div className="panel-grid">
              <Card>
                <CardHeader>
                  <CardTitle>Events & analytics</CardTitle>
                  <CardDescription>Recent renderer signals and optional console forwarding.</CardDescription>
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
                          [...events].reverse().slice(0, 10).map((event) => (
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
            </div>
          </section>
        </div>
      ) : (
        <div className="manager-grid">
          <Card>
            <CardHeader>
              <CardTitle>Layout studio</CardTitle>
              <CardDescription>Edit and publish layouts per screen and version.</CardDescription>
            </CardHeader>
            <CardContent className="stack">
              <div className="form-grid">
                <div>
                  <Label htmlFor="layoutScreen">Screen</Label>
                  <select
                    id="layoutScreen"
                    className="input"
                    value={layoutScreen}
                    onChange={(e) => setLayoutScreen(e.target.value)}
                  >
                    {SCREEN_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="layoutVersion">Layout version</Label>
                  <Input
                    id="layoutVersion"
                    value={layoutVersion}
                    onChange={(e) => setLayoutVersion(e.target.value)}
                    placeholder="v1, v2"
                  />
                </div>
              </div>
              <Textarea
                value={layoutDraft}
                onChange={(e) => setLayoutDraft(e.target.value)}
                placeholder='Paste or edit layout JSON for this screen'
              />
              <div className="button-row">
                <Button onClick={() => handleSaveLayout(false)}>Save draft</Button>
                <Button variant="outline" onClick={() => handleSaveLayout(true)}>
                  Publish layout
                </Button>
              </div>
              {(layoutStatus || managerMessage) && (
                <div className="muted-strong">{layoutStatus || managerMessage}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Experiment lab</CardTitle>
              <CardDescription>Control/treatment variants and rollout notes.</CardDescription>
            </CardHeader>
            <CardContent className="stack">
              <div className="mini-table">
                <div className="mini-table__head">
                  <span>Name</span>
                  <span>Variants</span>
                  <span>Audience</span>
                  <span>Status</span>
                </div>
                {experimentsList.map((exp) => (
                  <div className="mini-table__row" key={exp.name}>
                    <strong>{exp.name}</strong>
                    <span className="muted">
                      {exp.control} vs {exp.treatment}
                    </span>
                    <span>{exp.audience}</span>
                    <span className="pill">{exp.status}</span>
                  </div>
                ))}
              </div>
              <div className="form-grid">
                <div>
                  <Label htmlFor="expName">Name</Label>
                  <Input
                    id="expName"
                    value={newExperiment.name}
                    onChange={(e) => setNewExperiment((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="exp_checkout_hero"
                  />
                </div>
                <div>
                  <Label htmlFor="expControl">Control</Label>
                  <Input
                    id="expControl"
                    value={newExperiment.control}
                    onChange={(e) => setNewExperiment((prev) => ({ ...prev, control: e.target.value }))}
                    placeholder="A"
                  />
                </div>
                <div>
                  <Label htmlFor="expTreatment">Treatment</Label>
                  <Input
                    id="expTreatment"
                    value={newExperiment.treatment}
                    onChange={(e) => setNewExperiment((prev) => ({ ...prev, treatment: e.target.value }))}
                    placeholder="B"
                  />
                </div>
                <div>
                  <Label htmlFor="expAudience">Audience</Label>
                  <Input
                    id="expAudience"
                    value={newExperiment.audience}
                    onChange={(e) => setNewExperiment((prev) => ({ ...prev, audience: e.target.value }))}
                    placeholder="all, US, beta_users"
                  />
                </div>
              </div>
              <div className="button-row">
                <Button variant="outline" onClick={() => handleCreateExperiment("draft")}>
                  Save draft
                </Button>
                <Button onClick={() => handleCreateExperiment("active")}>Launch experiment</Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Segments & audiences</CardTitle>
              <CardDescription>Targeting rules per cohort.</CardDescription>
            </CardHeader>
            <CardContent className="stack">
              <div className="mini-table">
                <div className="mini-table__head">
                  <span>Name</span>
                  <span>Country</span>
                  <span>Rule</span>
                  <span>Status</span>
                </div>
                {segmentsList.map((seg) => (
                  <div className="mini-table__row" key={seg.name}>
                    <strong>{seg.name}</strong>
                    <span className="muted">{seg.country ?? "Any"}</span>
                    <span className="muted">{seg.rule}</span>
                    <span className="pill">{seg.status}</span>
                  </div>
                ))}
              </div>
              <div className="form-grid">
                <div>
                  <Label htmlFor="segmentName">Segment name</Label>
                  <Input
                    id="segmentName"
                    value={newSegment.name}
                    onChange={(e) => setNewSegment((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="vip_users"
                  />
                </div>
                <div>
                  <Label htmlFor="segmentCountry">Country</Label>
                  <Input
                    id="segmentCountry"
                    value={newSegment.country}
                    onChange={(e) => setNewSegment((prev) => ({ ...prev, country: e.target.value }))}
                    placeholder="Any"
                  />
                </div>
                <div>
                  <Label htmlFor="segmentRule">Rule</Label>
                  <Input
                    id="segmentRule"
                    value={newSegment.rule}
                    onChange={(e) => setNewSegment((prev) => ({ ...prev, rule: e.target.value }))}
                    placeholder='appVersion >= 2.0.0 && locale == "en"'
                  />
                </div>
                <div>
                  <Label htmlFor="segmentStatus">Status</Label>
                  <select
                    id="segmentStatus"
                    className="input"
                    value={newSegment.status}
                    onChange={(e) => setNewSegment((prev) => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="active">active</option>
                    <option value="paused">paused</option>
                    <option value="draft">draft</option>
                  </select>
                </div>
              </div>
              <div className="button-row">
                <Button variant="outline" onClick={() => handleCreateSegment("draft")}>
                  Save draft
                </Button>
                <Button onClick={() => handleCreateSegment(newSegment.status || "active")}>Save segment</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
