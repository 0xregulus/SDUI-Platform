# C4: Container Diagram

```mermaid
C4Container
title Server-Driven UI - Containers

Person(user, "End User")

System_Boundary(client, "Clients") {
  Container(webApp, "Web App", "Next.js + React", "Renders Kokonut UI")
  Container(mobileApp, "Mobile App", "React Native", "Renders native UI")
}

System_Boundary(server, "UI Server") {
  Container(api, "UI API", "Node/Next API", "Exposes UI endpoints")
  Container(dsl, "Screen DSL Engine", "TypeScript", "Generates UISchema")
  Container(services, "Services Layer", "TS Modules", "Flags, experiments, rollouts, capabilities")
}

System_Ext(flagSvc, "Feature Flag Provider", "")
System_Ext(analyticsSvc, "Analytics Service", "")
System_Ext(apiBackend, "Business Domain APIs", "")

Rel(webApp, api, "GET /ui/:screenId")
Rel(mobileApp, api, "GET /ui/:screenId")

Rel(api, dsl, "Build UISchema")
Rel(dsl, services, "Resolve variants, bindings, capabilities")
Rel(services, flagSvc, "Fetch variants")

Rel(webApp, analyticsSvc, "Send analytics")
Rel(mobileApp, analyticsSvc, "Send analytics")

Rel(webApp, apiBackend, "Data fetch via bindings")
Rel(mobileApp, apiBackend, "Data fetch via bindings")
```