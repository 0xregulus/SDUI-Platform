# Server-Driven UI Platform Documentation

This directory contains the **product and technical documentation** for the Server-Driven UI (SDUI) Platform that powers:

- **Dynamic, server-defined screens**
- **Cross-platform rendering (Web + React Native)**
- **Feature flags, experiments, and rollouts**
- **Capability-aware component delivery**
- **Unified analytics across all surfaces**

If you're touching **core UX flows, experimentation, or platform architecture**, this is the entry point.

## How to Use (quick start)
- Run unit tests: `npm test`
- Registry coverage gate: `npm run test:registry`
- Start inspector (web): `npm run dev --workspace=@sdui/web` then open the Vite dev server URL
- Start UI server (if you want live schemas): `npm run dev --workspace=@sdui/server` (otherwise the inspector will auto-fallback to local definitions and log a fetch warning)
- Build inspector bundle: `npm run build:web`
- Load a screen in inspector: set `screenId`, platform/appVersion/country/segment, then “Fetch server” (or “Use fallback” for local definitions per screen)
- Experiment overrides: set `exp_home_hero` / `home_list_layout` fields and reload in inspector, or manage via the UI Manager tab
- UI Manager: edit layouts, experiments, and segments from the “UI Manager” tab (see screenshots)

## Screenshots

Inspector (device preview + controls):

![Inspector view](./Screenshot%20Inpector.png)

UI Manager (layouts, experiments, segments):

![UI Manager view](./Screenshot%20UI%20Manager.png)


## 1. Documents

### 1.1 Product Requirements

- **[PRD.md](./PRD.md)**  
  Defines *why* this platform exists and *what* it must deliver:
  - Business and strategic objectives
  - In-scope vs out-of-scope
  - Functional and non-functional requirements
  - Success metrics and roll-out expectations

Use this when:
- You need context for roadmap decisions.
- You’re aligning with stakeholders or leadership.
- You’re evaluating whether a new use case fits the platform.


### 1.2 Technical Design

- **[TDD.md](./TDD.md)**  
  Defines *how* the platform is built:
  - SDUI schema model
  - Screen Definition DSL (`defineScreen`, `buildScreenFromDefinition`)
  - Flags, experiments, rollout matrix, and capability matrix
  - Conditional data bindings
  - Web / RN renderer design
  - Analytics strategy
  - Risks and mitigations

Use this when:
- You’re implementing or modifying screen definitions.
- You’re integrating a new flag/experiment provider.
- You’re wiring a new screen into the registry.
- You’re onboarding new engineers to the SDUI stack.


## 2. Architecture Diagrams

All diagrams are in **Mermaid** so they can render in GitHub / GitLab / Notion / MkDocs, etc.

Located under: `./architecture/`

### 2.1 System Context

- **[context-diagram.md](./architecture/context-diagram.md)**  
  Shows the SDUI platform in relation to:
  - Web app
  - Mobile app
  - Flag/experiment provider
  - Analytics platform
  - Business APIs

Use this for:
- Explaining the big picture to non-engineering stakeholders.
- High-level architecture reviews.


### 2.2 Container Diagram

- **[container-diagram.md](./architecture/container-diagram.md)**  
  Breaks the system into:
  - UI Server (API, DSL, services)
  - Web / Mobile clients
  - External providers

Use this for:
- Scoping changes affecting only server vs client.
- Clarifying ownership lines between teams.


### 2.3 Component Diagram (Server)

- **[component-diagram.md](./architecture/component-diagram.md)**  
  Shows the internal server components:
  - ScreenRegistry
  - Screen DSL Engine
  - Screen Definitions
  - FeatureFlagsService
  - ExperimentsService
  - RolloutMatrixService
  - CapabilitiesService
  - DataBindingsBuilder
  - TargetingContextBuilder

Use this when:
- You’re adding/modifying a screen definition.
- You’re touching flags/experiments/rollouts.
- You’re debugging why a screen variant is being served.


### 2.4 Sequence: Fetch & Render

- **[sequence-fetch-render.md](./architecture/sequence-fetch-render.md)**  
  Describes end-to-end flow:
  1. Client calls `/ui/:screenId`
  2. Server builds `UserContext`
  3. DSL resolves flags, experiments, rollouts, capabilities, bindings
  4. Server returns `UISchema`
  5. Client renders via renderer + dataBindings

Use this for:
- Understanding how a particular screen is built.
- Onboarding frontend/backend engineers to the SDUI lifecycle.


### 2.5 Sequence: Analytics

- **[sequence-analytics.md](./architecture/sequence-analytics.md)**  
  Shows how UI interactions turn into analytics events:
  - Button press → Renderer → AnalyticsClient → vendor SDK

Use this when:
- You’re instrumenting new events.
- You’re debugging missing/incorrect analytics.


## 3. How This Fits Into the Codebase

Recommended structure (for reference):

```text
apps/
  web/
    ... (uses @strategy/ui-web)
  mobile/
    ... (uses @strategy/ui-native)
packages/
  ui-schema/
  ui-server/
    dsl/
      screenDsl.ts
    core/
      screens/
        homeScreenDef.ts
        ...
      screenRegistry.ts
      dataBindingsBuilder.ts
      screens/
        showcaseScreen.ts (component placeholder/demo)
    services/
      featureFlags.ts
      experiments.ts
      rolloutMatrix.ts
      capabilities.ts
      targeting.ts
 ui-web/
    UiRendererWeb.tsx
    componentRegistryWeb.tsx
    AnalyticsContext.tsx
 ui-native/
    UiRendererNative.tsx
    componentRegistryNative.tsx
```

## 4. How to Work With This Platform

4.1 Adding a New Screen
	1.	Define its behavior with the Screen DSL (see TDD.md):
	  •	flag(), experiment(), rollout(), supports(), bindings(), c(), when()
	2.	Register it in ScreenRegistry.
	3.	Implement or map components in:
	  •	componentRegistryWeb
	  •	componentRegistryNative
	4.	Validate output UISchema with unit tests.
	5.	Wire analytics events where needed.

4.1.1 Using the Inspector
	• Switch to the “Inspector” tab.
	• Choose `screenId` (home/profile/showcase), platform/appVersion, country/segment, and experiment overrides.
	• Click “Fetch server schema” to hit the UI server (needs @sdui/server running) or “Use fallback definition” for local definitions.
	• The device frame renders the schema; the “Events & analytics” panel shows the last 10 renderer signals.

4.1.1 Auth + Runtime Validation
	•	UI API enforces auth when env vars are set:
		•	INTERNAL_API_KEY → expect x-api-key header
		•	INTERNAL_JWT_SECRET → expect Bearer token signed with the secret
	•	Schema runtime validation (AJV) is enabled when VALIDATE_SCHEMA=true. On failure, API returns a safe fallback schema and logs an error.

4.2 Using the UI Manager
	• Switch to the “UI Manager” tab.
	• Layout studio: select screen + version, edit layout JSON, then “Save draft” or “Publish layout” (no backend persistence yet; this is for planning/previewing).
	• Experiment lab: view existing experiments, add control/treatment/audience, and mark as draft or launch.
	• Segments: view cohorts, edit rule/country/status, and save as draft/active/paused.
	• Status toasts appear inline; renderer still uses definitions in code or server responses.

4.3 Changing Rollouts or Experiments
	•	Use the rollout matrix and/or flag provider rules.
	•	Avoid hardcoding client-side logic.
	•	Validate with:
	•	local schema snapshot tests
	•	test accounts with specific headers (platform/version/country/segment).

4.4 Extending the UI Manager (lightweight plan)
	• Persist layouts/experiments/segments: add an API in @sdui/server and wire the UI Manager actions to POST/PUT endpoints.
	• Add preview: reuse `buildScreenFromDefinition` with edited JSON to render directly in the device frame.
	• Add versioning: back the layout/experiment lists with datastore entries keyed by screen/version/environment.
	• Add RBAC: gate manager actions behind auth (e.g., internal header or simple login).

If you’re adding or changing anything material in the SDUI stack, update PRD.md and TDD.md in the same PR. This keeps product, platform, and execution tightly aligned.
