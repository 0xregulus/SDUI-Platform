# C4: Component Diagram (UI Server)

```mermaid
C4Component
title UI Server - Components

Container(api, "UI API", "Node/Express or Next")

Component(screenRegistry, "ScreenRegistry", "Resolve screenId → Definition")
Component(screenDsl, "Screen DSL Engine", "defineScreen, buildScreenFromDefinition")
Component(screenDefs, "Screen Definitions", "homeScreenDef, profileScreenDef, etc.")

Component(flags, "FeatureFlagsService", "wraps LaunchDarkly/Statsig")
Component(exps, "ExperimentsService", "variant assignment")
Component(rollouts, "RolloutMatrixService", "country/version/segment rollouts")
Component(capabilities, "CapabilitiesService", "component support matrix")
Component(bindings, "DataBindingsBuilder", "conditional endpoints")
Component(targeting, "TargetingContextBuilder", "UserContext from headers")

Rel(api, targeting, "Build user context")
Rel(api, screenRegistry, "buildScreen(screenId, ctx)")

Rel(screenRegistry, screenDsl, "buildScreenFromDefinition")
Rel(screenDsl, screenDefs, "execute definition")

Rel(screenDsl, flags, "flag()")
Rel(screenDsl, exps, "experiment()")
Rel(screenDsl, rollouts, "rollout()")
Rel(screenDsl, capabilities, "supports()")
Rel(screenDsl, bindings, "bindings()")
```