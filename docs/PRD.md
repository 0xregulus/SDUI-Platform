# Server-Driven UI Platform — Product Requirements Document (PRD)

**Version:** 1.0  
**Owner:** Platform / Core Services  
**Platforms:** Web (placeholder renderer + inspector), React Native  
**Purpose:** Unify UI delivery, experimentation, and rollout logic across platforms through a Server-Driven UI (SDUI) architecture.

---

# 0. Executive Summary

We are building a Server-Driven UI Platform that generates UI layouts on the server using a Screen Definition DSL. The client applications (Web + RN) render these layouts using universal renderers.

The system enables:

- UI updates without client releases  
- Server-side experiments & feature flags  
- Fine-grained rollout control  
- Unified analytics  
- Cross-platform parity with platform-specific components  
- Declarative and safe UI composition with a DSL  

This platform is foundational to scaling product iteration, experimentation velocity, and safe UI evolution.

---

# 1. Product Objectives

## 1.1 Strategic Goals
- Decrease release cycle dependency for UI changes.
- Increase iteration velocity for experiments.
- Enforce predictable cross-platform design patterns.
- Provide a composable UI DSL for faster feature delivery.
- Support safe rollouts, kill switches, per-country personalized layouts.

## 1.2 Measurable Outcomes
| Metric | Baseline | Target |
|--------|----------|---------|
| UI update cycle | 7 days | < 10 minutes |
| Experiment launch | 2–3 days | < 30 minutes |
| Rollback time | Hours | Instant |
| Web & Native parity | N/A | 90% parity |
| Release dependency | High | Near zero for UI/flow changes |

**Current Rollout Focus (v0)**  
- First shadow-mode screen: **home** (segment: `shadow_mode`)  
- Control segment: `control` → receives native version; shadow → receives SDUI schema behind `home_shadow_mode`.

---

# 2. Scope

## In Scope
- Server-driven UI schema generator  
- DSL for screen definitions  
- Feature flags & experimentation integration  
- Rollout matrix (country, segment, version)  
- Capability matrix (component support by platform)  
- Conditional data bindings  
- Web renderer (placeholder components + inspector tool)  
- RN renderer (native components)  
- Universal analytics wiring  

## Out of Scope
- CMS / screen editor (Phase 2) — mock editor lives in inspector; production store TBD  
- Automated screenshot diffing (Phase 2)  

---

# 3. System Overview

## 3.1 Architecture Summary
- Server generates a `UISchema` from a declarative DSL.
- Clients render using local component registries.
- Server controls all variants (A/B), flags, rollouts, and UI flow.
- Analytics events automatically include experimental context.

---

# 4. Detailed Requirements

## 4.1 Functional Requirements
- **FR-1**: Render UI from server-provided schema.
- **FR-2**: Server-side A/B and MVT experiments.
- **FR-3**: Feature flags and kill switches.
- **FR-4**: Rollout logic based on platform, region, segment, version.
- **FR-5**: Dynamic data bindings with variant-specific endpoints.
- **FR-6**: Cross-platform component fallback.
- **FR-7**: Analytics tracked per screen + component.
- **FR-8**: Schema versioning and graceful fallback.

## 4.2 Non-Functional Requirements
- **Latency**: Schema generation < 20ms P99.  
- **Safety**: Never send component types unsupported by clients.  
- **Observability**: Structured logs for each schema build.  
- **Security**: Auth required for `/ui/:screenId`.

---

# 5. Success Metrics

- Experiment throughput increases by 3×.  
- App releases for UI changes drop by >70%.  
- Crash-free fallback >99.9%.  
- Zero critical UI regressions from rollouts.

---

# 6. Appendices

- See `/TDD.md` for technical architecture (inspector + renderer updates).  
- See `/architecture/` for diagrams (C4 + sequences).  
