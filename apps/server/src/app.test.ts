import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "./app";

describe("GET /ui/:screenId", () => {
  const canListen = process.env.ALLOW_SERVER_LISTEN === "true";
  const maybeIt = canListen ? it : it.skip;

  maybeIt("returns schema when screen exists", async () => {
    const app = createApp();
    const res = await request(app).get("/ui/home").set({
      "x-platform": "web",
      "x-app-version": "2.0.0",
      "accept-language": "en-US",
      "x-shadow-mode": "shadow"
    });
    expect(res.status).toBe(200);
    expect(res.body.screenId).toBe("home");
    expect(res.body.layout).toBeDefined();
  });

  maybeIt("returns fallback when home shadow rollout is off", async () => {
    const app = createApp();
    const res = await request(app).get("/ui/home").set({
      "x-platform": "web",
      "x-app-version": "2.0.0",
      "x-user-segment": "control",
      "accept-language": "en-US"
    });
    expect(res.status).toBe(200);
    expect(res.body.trackingId).toContain("fallback_home");
    expect(res.body.layout?.children?.[0]?.type).toBe("section");
  });

  maybeIt("serves home schema when shadow rollout matches", async () => {
    const app = createApp();
    const res = await request(app).get("/ui/home").set({
      "x-platform": "web",
      "x-app-version": "2.0.0",
      "x-user-segment": "shadow_mode",
      "accept-language": "en-US",
      "x-shadow-mode": "shadow"
    });
    expect(res.status).toBe(200);
    expect(res.body.trackingId).not.toContain("fallback_home");
    expect(res.body.layout?.type).toBe("screen");
  });

  maybeIt("returns fallback when schema validation fails", async () => {
    process.env.VALIDATE_SCHEMA = "true";
    const invalidSchema = { version: "1.0.0", schemaVersion: "1.0.0", screenId: "test", layout: {} };
    const app = createApp({
      registry: { build: async () => invalidSchema } as any,
      rollouts: { resolve: async () => "shadow" } as any
    });
    const res = await request(app).get("/ui/test").set({ "x-platform": "web", "x-app-version": "1.0.0" });
    expect(res.status).toBe(200);
    expect(res.body.screenId).toBe("test");
    expect(res.body.trackingId).toContain("fallback_test");
    delete process.env.VALIDATE_SCHEMA;
  });

  maybeIt("returns fallback when build throws", async () => {
    const app = createApp({
      registry: { build: async () => Promise.reject(new Error("boom")) } as any,
      rollouts: { resolve: async () => "shadow" } as any
    });
    const res = await request(app).get("/ui/test").set({ "x-platform": "web", "x-app-version": "1.0.0" });
    expect(res.status).toBe(200);
    expect(res.body.trackingId).toContain("fallback_test");
  });

  maybeIt("enforces auth when INTERNAL_API_KEY set", async () => {
    process.env.INTERNAL_API_KEY = "secret";
    const app = createApp();
    const res = await request(app).get("/ui/home");
    expect(res.status).toBe(401);
    delete process.env.INTERNAL_API_KEY;
  });
});
