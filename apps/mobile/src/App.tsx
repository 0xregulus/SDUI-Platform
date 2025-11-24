import React from "react";
import { renderSchemaNative, resolveDataBindings } from "@sdui/ui-native";
import { homeScreenDefinition, buildScreenFromDefinition } from "@sdui/ui-server";
import {
  ConfigCapabilitiesService,
  ConfigRolloutMatrixService,
  InMemoryExperimentsService,
  InMemoryFeatureFlagsService
} from "@sdui/ui-server";
import { UserContext } from "@sdui/ui-schema";

const fallbackContext: UserContext = {
  platform: "ios",
  appVersion: "2.0.0",
  locale: "en-US"
};

const fallbackSchemaPromise = buildScreenFromDefinition(homeScreenDefinition, fallbackContext, {
  featureFlags: new InMemoryFeatureFlagsService({ flag_home_quick_actions: true }),
  experiments: new InMemoryExperimentsService({ exp_home_hero: "A" }),
  rollouts: new ConfigRolloutMatrixService(),
  capabilities: new ConfigCapabilitiesService()
});

const SERVER_BASE = (globalThis as any).UI_SERVER_URL ?? "http://localhost:3000";

async function fetchServerSchema(screenId: string, timeoutMs = 2000): Promise<any> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const res = await fetch(`${SERVER_BASE}/ui/${screenId}`, {
    headers: {
      "x-platform": "ios",
      "x-app-version": "2.0.0",
      "accept-language": fallbackContext.locale,
      "x-shadow-mode": "shadow"
    },
    signal: controller.signal
  });
  clearTimeout(timeout);
  if (!res.ok) throw new Error(`Server schema fetch failed: ${res.status}`);
  return res.json();
}

export function App() {
  const [schema, setSchema] = React.useState<any>(null);
  const [resolvedData, setResolvedData] = React.useState<Record<string, unknown>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [bindingStatus, setBindingStatus] = React.useState<Record<string, "loading" | "loaded" | "error">>({});
  const [usingServerSchema, setUsingServerSchema] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const fallback = await fallbackSchemaPromise;
        if (!cancelled) {
          await hydrate(fallback, false);
        }

        const built = await fetchServerSchema("home", 1200);
        if (cancelled) return;
        await hydrate(built, true);
      } catch (error) {
        console.warn("server_schema_fetch_failed", (error as Error).message);
      }
    };

    const hydrate = async (built: any, markServer: boolean) => {
      setSchema(built);
      setUsingServerSchema(markServer);
      const keys = Object.keys(built.dataBindings ?? {});
      setBindingStatus(keys.reduce((acc, key) => ({ ...acc, [key]: "loading" as const }), {}));
      const { data, errors: errs } = await resolveDataBindings(
        built,
        async (config) => ({ endpoint: config.endpoint }),
        { retries: 2, timeoutMs: 1500 }
      );
      if (!cancelled) {
        setResolvedData(data);
        setErrors(errs);
        setBindingStatus((prev) => ({
          ...prev,
          ...Object.fromEntries(Object.keys(data).map((key) => [key, "loaded"] as const)),
          ...Object.fromEntries(Object.keys(errs).map((key) => [key, "error"] as const))
        }));
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!schema) return null;

  // In a real RN app, you would return the rendered tree. Here we just return null placeholder.
  renderSchemaNative(schema, {
    data: resolvedData,
    metrics: {
      onUnsupported: (type) => console.warn("unsupported_component_native", { type }),
      onMissingBinding: (key) => console.warn("unused_binding_native", { key }),
      onRenderComplete: (data) => console.info("render_complete_native", data)
    }
  });
  if (Object.keys(bindingStatus).length > 0) {
    console.info("binding_status", bindingStatus, errors);
  }
  return null;
}
