# C4: System Context Diagram

```mermaid
C4Context
title Server-Driven UI Platform - Context

Person(user, "End User", "Uses web or mobile app")

System_Boundary(sdui, "Server-Driven UI Platform") {
  System(webApp, "Web App", "Next.js + Kokonut UI")
  System(mobileApp, "Mobile App", "React Native")
  System(uiServer, "UI Server", "Generates UISchema via DSL")
}

System_Ext(flagSvc, "Feature Flag / Experiment Service", "")
System_Ext(analyticsSvc, "Analytics Platform", "")
System_Ext(apiBackend, "Business API Backend", "")

Rel(user, webApp, "Uses")
Rel(user, mobileApp, "Uses")

Rel(webApp, uiServer, "GET /ui/:screenId")
Rel(mobileApp, uiServer, "GET /ui/:screenId")

Rel(uiServer, flagSvc, "Evaluate flags/experiments")
Rel(webApp, analyticsSvc, "Sends analytics")
Rel(mobileApp, analyticsSvc, "Sends analytics")

Rel(webApp, apiBackend, "Fetch dataBindings endpoints")
Rel(mobileApp, apiBackend, "Fetch dataBindings endpoints")
```