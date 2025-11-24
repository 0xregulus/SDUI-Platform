# Server-Driven UI Platform — Technical Design Document (TDD)

**Version:** 1.0  
**Owner:** Platform / Core Services  
**Scope:** Server-Driven UI Platform, Screen DSL Engine, Web/RN renderers


# 1. Architecture Overview

The platform consists of:

- **`ui-schema/`** — shared schema definitions  
- **`ui-server/`** — DSL engine, flags/experiments, rollout logic, capability matrix  
 - **`ui-web/`** — Web renderer with placeholder components + inspector tool  
 - **`ui-native/`** — RN renderer with native components  

The server generates a `UISchema` JSON document describing the UI layout, data bindings, analytics, and variants. Clients dynamically render based on local component registries.


# 2. Data Models

## 2.1 UISchema

```ts
interface UISchema {
  version: string;
  screenId: string;
  trackingId?: string;
  meta?: Record<string, any>;
  layout: UIComponentNode;
  dataBindings?: Record<string, UIDatapointConfig>;
  experiments?: Record<string, any>;
}
```

## 2.2 UIComponentNode

```ts
interface UIComponentNode {
  id?: string;
  type: string;
  props?: Record<string, any>;
  data?: { source?: string };
  analytics?: { screenEvent?: string; componentEvent?: string };
  children?: UIComponentNode[];
}
``` 

## 2.3 UserContext

```ts
type UserContext = {
  userId?: string;
  platform: "ios" | "android" | "web";
  appVersion: string;
  locale: string;
  country?: string;
  attributes?: Record<string, any>;
};
```


## 3. Server Design (ui-server)

### 3.1 Targeting Context

Constructed via request headers:

x-user-id  
x-platform  
x-app-version  
x-user-segment  
x-country  
accept-language

### 3.2 Feature Flags

Implementation uses provider (LaunchDarkly/Statsig).
Exposed via DSL helper:

flag("flag_home_quick_actions")

Auth:
- INTERNAL_API_KEY → expect x-api-key header
- INTERNAL_JWT_SECRET → expect Bearer JWT

Schema runtime validation:
- VALIDATE_SCHEMA=true enables AJV guard and returns safe fallback on validation failure.

### 3.3 Experiments

Same provider interface as flags:

experiment("exp_home_hero", "A")

Diagnostics:
- Http provider exposes an `onAssignment` hook for logging/metrics of variant choices.

### 3.4 Rollout Matrix

Code-driven rules for gradual rollout:

home_list_layout:
  - "v2" if country=BR && version>=2.0 && segment in ["power_user"]
  - "v1" fallback

home_shadow_mode:
  - "shadow" if segment="shadow_mode"
  - "off" if segment="control"

DSL helper:

rollout("home_list_layout", "v1")

### 3.5 Capability Matrix

Component support definition:

list_v2:
  ios: { minVersion: "2.1.0" }
  android: { minVersion: "2.1.0" }

DSL helper:

supports("list_v2")

### 3.6 Conditional Data Bindings

Dynamic binding resolution:

bindings({
  RECENT_TRANSACTIONS: {
    fallback: { endpoint: "/api/transactions/recent" },
    byVariant: { "home_list_layout:v2": { endpoint: "/recent_v2" } },
    byCountry: { BR: { endpoint: "/br/recent" } }
  }
}, variants)

### 3.7 Screen Definition DSL

Unified entrypoint for screen definitions:

defineScreen("home", async ({ flag, experiment, rollout, supports, c, when, bindings }) => {
  const heroVariant = await experiment("exp_home_hero", "A");
  const showQuick = await flag("flag_home_quick_actions");
  const listVariant = await rollout("home_list_layout", "v1");
  const listType = listVariant === "v2" && supports("list_v2") ? "list_v2" : "list";

  return {
    trackingId: `home_${heroVariant}_${listVariant}`,
    experiments: { exp_home_hero: heroVariant, home_list_layout: listVariant },
    dataBindings: bindings({...}, { home_list_layout: listVariant }),
    layout: c("screen", {}, [
      c(heroVariant === "B" ? "hero_compact" : "hero", {...}),
      when(showQuick, c("section", {...})),
      c(listType, { id: "recent_activity" })
    ])
  };
});

### 3.8 Showcase Screen

`showcaseScreen` is a placeholder/demo screen that renders hero, list/list_v2, tile/card, banner, form/input, and button components. Use it to visually verify renderer regressions and capability coverage.



## 4. Client Design

### 4.1 Web (ui-web)

Component Registry

Maps type → placeholder component implementations (analytics-wrapped for actions).

Renderer
	•	Recursively renders UIComponentNode
	•	Emits analytics events (screen/component impressions + action events for button/form/input)
	•	Resolves `dataBindings` with retry/timeout, injects data into nodes, surfaces missing/unused bindings via metrics callbacks
	•	Fallback to unsupported component (server already prunes via capability guard)

Inspector (apps/web)
	•	Controls: screenId, platform, appVersion, country, segment; fetch server schema or local fallback.
	•	Panels: rendered preview, schema JSON, data-binding status, analytics event table (optional console forwarding).
	•	CMS/editor mock: JSON textarea → `validateUISchema` → Preview; draft/publish saved to localStorage.
	•	Run: `npm run dev --workspace=@sdui/web`

### 4.2 React Native (ui-native)

Same architecture as Web, with native components.


## 5. Analytics Design

Client library wraps all events with:
	•	screenId
	•	trackingId
	•	experiments
	•	componentId

Server attaches analytics metadata to schema nodes.

Events:
	•	Screen impressions
	•	Component impressions
	•	Button/action clicks


## 6. Sequence Flows

See /architecture/*.md for diagrams.


## 7. Risks
	•	Misconfigured DSL → PR test suite required.
	•	Client registry mismatch → capability matrix + fallback.
	•	Flag provider latency → caching + timeouts.


## 8. Future Extensions
	•	CMS-backed visual editor
	•	Loop/slot DSL extensions
	•	Automated SDUI component contract tests
