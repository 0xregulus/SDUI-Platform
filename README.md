# SDUI Platform

**A TypeScript monorepo for server-driven UI: the server builds a JSON screen schema per user context (platform, app version, country, segment, flags, experiments), and web/native renderers turn that schema into UI.**

![Inspector view](./docs/Screenshot%20Inpector.png)

## What it does and why

Mobile and web apps usually hardcode their screens, so changing a layout, running an A/B test or rolling a feature out to one market means shipping a new client release. Server-driven UI (SDUI) moves that decision to the server: the client asks for a screen and receives a description of what to render.

This repo implements that loop end to end:

- **Screen DSL** – screens are written as code with `defineScreen()` and helpers like `flag()`, `experiment()`, `rollout()`, `supports()`, `when()`, `bindings()` and `c()` (create a component node).
- **Targeting** – a `UserContext` is built from request headers (`x-platform`, `x-app-version`, `accept-language`, `x-country`, `x-user-segment`, `x-user-id`).
- **Flags, experiments and rollouts** – in-memory services by default, or HTTP-backed services (with timeout and TTL cache) when their URLs are set. A config-based rollout matrix picks variants by country, segment and minimum app version.
- **Capability matrix** – the server only sends components a given platform/version supports (for example, `list_v2` falls back to `list`).
- **Conditional data bindings** – a screen declares data sources whose endpoint changes by variant or country (for example, `RECENT_TRANSACTIONS` for the BR market).
- **Schema validation** – a JSON Schema checked with AJV; on a build or validation failure the API returns a safe fallback screen instead of an error.
- **Renderers** – a React web renderer and a native renderer with component registries, unsupported-component and missing-binding metrics, and analytics hooks.
- **Inspector + UI Manager (web app)** – preview screens in a device frame with different contexts and experiment overrides, view renderer events, and draft layouts, experiments and segments (UI-only; nothing is persisted).

Three example screens are registered: `home` (a fintech-style dashboard with balance, rewards, quick actions and recent transactions), `profile` and `showcase` (a demo of all components).

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    WEB["apps/web<br/>Inspector + UI Manager<br/>(@sdui/ui-web renderer)"]
    NATIVE["@sdui/ui-native renderer<br/>(no mobile app in repo)"]
  end

  subgraph Server["apps/server (Express)"]
    API["GET /ui, GET /ui/:screenId<br/>auth middleware, fallback"]
    REG["@sdui/ui-server<br/>ScreenRegistry + DSL"]
    SVC["Flags / Experiments /<br/>Rollouts / Capabilities"]
  end

  SCHEMA["@sdui/ui-schema<br/>types + AJV validation"]
  EXT["Optional external<br/>flag & experiment services"]

  WEB -- "headers: platform, version,<br/>country, segment" --> API
  API --> REG --> SVC
  SVC -. "HTTP, if configured" .-> EXT
  API -- "UISchema JSON" --> WEB
  REG --- SCHEMA
  WEB --- SCHEMA
  NATIVE --- SCHEMA
  WEB -. "fallback: builds screens locally<br/>if the server is unreachable" .-> REG
```

Request flow: client calls `GET /ui/:screenId` → server builds a `UserContext` from headers → the screen definition resolves flags, experiments, rollouts, capabilities and data bindings → server returns a `UISchema` → client renders it via its component registry. More diagrams (context, container, component, sequence) are in [`docs/architecture/`](./docs/architecture/).

## Tech stack

- **Language:** TypeScript (npm workspaces monorepo, `tsc -b` project references)
- **Server:** Node.js, Express, `jsonwebtoken` (optional auth)
- **Schema:** JSON Schema + AJV / `ajv-formats`
- **Web:** React 18, Vite
- **Tests:** Vitest (jsdom), Supertest, snapshot tests for screen output
- **Tooling:** ESLint, Prettier, GitHub Actions CI (typecheck + tests on Node 20)

## Run it locally

Requires Node.js 20 (the version CI uses).

```bash
npm install

# Tests: unit, snapshot, renderer and API tests
npm test

# Registry contract test only (every component type used by the example screens has a web and a native renderer)
npm run test:registry

# Typecheck / build all packages
npm run typecheck
npm run build

# UI server on http://127.0.0.1:3001
npm run dev --workspace=@sdui/server

# Web Inspector + UI Manager (Vite dev server)
npm run dev --workspace=@sdui/web
```

In the Inspector, pick a `screenId` (`home` / `profile` / `showcase`), platform, app version, country, segment and experiment overrides, then **Fetch server** or **Use fallback** (builds the screen in the browser from the local definitions).

Quick API check once the server is running:

```bash
curl http://127.0.0.1:3001/ui
curl -H "x-platform: ios" -H "x-app-version: 2.2.0" -H "x-country: BR" \
     -H "x-shadow-mode: shadow" http://127.0.0.1:3001/ui/home
```

(`home` returns the fallback screen unless the `home_shadow_mode` rollout resolves to `shadow`, here forced with the `x-shadow-mode` header.)

### Environment variables

All are optional; without them the server runs with in-memory services and no auth.

| Variable | Used by | Effect |
| --- | --- | --- |
| `PORT`, `HOST` | server | Listen address (defaults `3001`, `127.0.0.1`) |
| `INTERNAL_API_KEY` | server | Require a matching `x-api-key` header |
| `INTERNAL_JWT_SECRET` | server | Accept a `Bearer` JWT signed with this secret |
| `VALIDATE_SCHEMA` | server | `true` validates each response with AJV; failures return the fallback screen |
| `INTERNAL_FLAG_SERVICE_URL`, `INTERNAL_FLAG_SERVICE_API_KEY` | server | Use the HTTP feature-flag service |
| `INTERNAL_EXPERIMENT_SERVICE_URL`, `INTERNAL_EXPERIMENT_SERVICE_API_KEY` | server | Use the HTTP experiments service |
| `VITE_UI_SERVER_URL` | web | Server base URL for the Inspector (default `http://localhost:3001`) |
| `ALLOW_SERVER_LISTEN` | tests | `true` enables the API tests that open a socket (set in CI) |

## Project structure

```text
apps/
  server/          Express API: /ui and /ui/:screenId, auth middleware, safe fallback, JSON logs
  web/             Vite + React Inspector (device preview, event log) and UI Manager tab
packages/
  ui-schema/       UISchema types, component type list, JSON Schema + AJV validator
  ui-server/       Screen DSL, ScreenRegistry, example screens, flags/experiments/rollouts/
                   capabilities/targeting services, rollout + capability config
  ui-web/          React renderer, web component registry, analytics client
  ui-native/       Native renderer, native component registry, analytics client
  native-ui/       Placeholder native component primitives used by ui-native
docs/              PRD, technical design (TDD), architecture diagrams, screenshots
```

## Docs

- [Product requirements (PRD)](./docs/PRD.md)
- [Technical design (TDD)](./docs/TDD.md)
- [Docs index, Inspector and UI Manager guide](./docs/README.md)

![UI Manager view](./docs/Screenshot%20UI%20Manager.png)

## Limitations and next steps

- **Native is a renderer, not an app.** There is no mobile app in the repo, and `@sdui/native-ui` components are placeholders, so the native renderer is only exercised by tests.
- **UI Manager does not persist anything.** Layout, experiment and segment edits stay in the browser; the server has no write endpoints.
- **Config lives in code.** The rollout and capability matrices are static TypeScript, and default flags and experiments are in-memory.
- **Typecheck currently fails.** `npm run typecheck` (`tsc -b`) does not pass: locally it reports implicit-`any` and spread-type errors in `apps/server/src/app.ts` and `packages/ui-native/src/UiRendererNative.ts`, and on a clean CI checkout it fails with TS6305 (committed `tsconfig.tsbuildinfo` files with no matching `dist/` output). The CI typecheck step therefore fails before the tests run; `npm test` passes locally.
- **The web production build needs the packages built first.** `npm run build:web` resolves `@sdui/*` through each package's `dist/` entry, which exists only after a successful `npm run build`.
- **Header name mismatch.** The Inspector sends the segment as `x-segment`, while the server reads `x-user-segment`, so segment targeting from the Inspector's server fetch doesn't take effect.
- **Next steps:** persistence and RBAC for the UI Manager, in-app preview of edited layouts using `buildScreenFromDefinition`, and moving rollout and capability config to a datastore (see `docs/README.md` §4.4).
