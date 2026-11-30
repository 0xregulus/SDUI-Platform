import express from "express";
import { validateUISchema } from "@sdui/ui-schema";
import {
  buildUserContextFromHeaders,
  capabilitiesMatrix,
  ConfigCapabilitiesService,
  ConfigRolloutMatrixService,
  homeScreenDefinition,
  HttpExperimentsService,
  HttpFeatureFlagsService,
  InMemoryExperimentsService,
  InMemoryFeatureFlagsService,
  profileScreenDefinition,
  showcaseScreenDefinition,
  rolloutMatrix,
  ScreenRegistry
} from "@sdui/ui-server";
import { authMiddleware, structuredError } from "./middleware/auth";

type ServicesBundle = {
  registry: ScreenRegistry;
  rollouts: ConfigRolloutMatrixService;
};

function createServices(): ServicesBundle {
  const featureFlags =
    process.env.INTERNAL_FLAG_SERVICE_URL != null
      ? new HttpFeatureFlagsService({
        baseUrl: process.env.INTERNAL_FLAG_SERVICE_URL,
        apiKey: process.env.INTERNAL_FLAG_SERVICE_API_KEY,
        timeoutMs: 150,
        cacheTtlMs: 5_000
      })
      : new InMemoryFeatureFlagsService();

  const experiments =
    process.env.INTERNAL_EXPERIMENT_SERVICE_URL != null
      ? new HttpExperimentsService({
        baseUrl: process.env.INTERNAL_EXPERIMENT_SERVICE_URL,
        apiKey: process.env.INTERNAL_EXPERIMENT_SERVICE_API_KEY,
        timeoutMs: 150,
        cacheTtlMs: 5_000,
        onAssignment: ({ name, variant, context }) =>
          logInfo("experiment_assignment", { experiment: name, variant, userId: context.userId, platform: context.platform })
      })
      : new InMemoryExperimentsService();

  const rollouts = new ConfigRolloutMatrixService(rolloutMatrix);
  const capabilities = new ConfigCapabilitiesService(capabilitiesMatrix);

  const registry = new ScreenRegistry({
    featureFlags,
    experiments,
    rollouts,
    capabilities
  });

  registry.register(homeScreenDefinition);
  registry.register(profileScreenDefinition);
  registry.register(showcaseScreenDefinition);

  return { registry, rollouts };
}

export function createApp(services: Partial<ServicesBundle> = {}) {
  const app = express();
  const { registry, rollouts } = { ...createServices(), ...services } as ServicesBundle;

  app.use(express.json());

  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization, x-platform, x-app-version, accept-language, x-country, x-user-segment, x-shadow-mode, x-api-key");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  app.use(authMiddleware);

  app.get("/ui", (req, res) => {
    return res.json(registry.getIds());
  });

  app.get("/ui/:screenId", async (req, res) => {
    const ctx = buildUserContextFromHeaders(req.headers as Record<string, string>);
    const startedAt = Date.now();
    try {
      if (req.params.screenId === "home") {
        const shadowOverride = req.header("x-shadow-mode");
        const shadowVariant = shadowOverride ?? (await rollouts.resolve("home_shadow_mode", "off", ctx));
        if (shadowVariant !== "shadow") {
          logInfo("shadow_mode_control", {
            screenId: req.params.screenId,
            segment: ctx.segment,
            override: shadowOverride ?? "none"
          });
          return res.json(buildSafeFallback(req.params.screenId));
        }
      }

      const schema = await registry.build(req.params.screenId, ctx);
      if (process.env.VALIDATE_SCHEMA === "true") {
        const validation = validateUISchema(schema);
        if (!validation.valid) {
          logError("schema_validation_failed", { screenId: req.params.screenId, errors: validation.errors });
          return res.json(buildSafeFallback(req.params.screenId));
        }
      }
      logInfo("schema_built", {
        screenId: req.params.screenId,
        latencyMs: Date.now() - startedAt,
        experiments: schema.experiments,
        dataBindings: Object.keys(schema.dataBindings ?? {})
      });
      return res.json({ schemaVersion: schema.version, ...schema });
    } catch (error) {
      logError("schema_build_failed", { screenId: req.params.screenId, error: (error as Error).message });
      return res.json(buildSafeFallback(req.params.screenId));
    }
  });

  // 404 handler
  app.use((req, res) => structuredError(res, 404, "Not found", "not_found"));

  return app;
}

function buildSafeFallback(screenId: string) {
  return {
    version: "1.0.0",
    schemaVersion: "1.0.0",
    screenId,
    trackingId: `fallback_${screenId}`,
    layout: {
      type: "screen",
      children: [
        {
          type: "section",
          props: { title: "Something went wrong" },
          children: [
            {
              type: "banner",
              props: { message: "Please try again later." }
            }
          ]
        }
      ]
    }
  };
}

function logInfo(event: string, payload: Record<string, unknown>) {
  console.log(JSON.stringify({ level: "info", event, ...payload }));
}

function logError(event: string, payload: Record<string, unknown>) {
  console.error(JSON.stringify({ level: "error", event, ...payload }));
}
