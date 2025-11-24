# Sequence Diagram — Fetch & Render Screen

```mermaid
sequenceDiagram
    participant Web as Web App
    participant UIAPI as UI API
    participant Target as TargetingContext
    participant Reg as ScreenRegistry
    participant DSL as Screen DSL Engine
    participant Svc as Flag/Exp/Rollout Services
    participant FlagSvc as Provider

    Web->>UIAPI: GET /ui/home (headers: platform, version, country, segment)
    UIAPI->>Target: buildUserContext(headers)
    Target-->>UIAPI: UserContext

    UIAPI->>Reg: buildScreen("home", ctx)
    Reg->>DSL: buildScreenFromDefinition(homeScreenDef, ctx)

    DSL->>Svc: flag("flag_home_quick_actions")
    Svc->>FlagSvc: variation()
    FlagSvc-->>Svc: boolean
    Svc-->>DSL: boolean

    DSL->>Svc: experiment("exp_home_hero")
    FlagSvc-->>Svc: "A"/"B"
    Svc-->>DSL: Variant

    DSL->>Svc: rollout("home_list_layout")
    Svc-->>DSL: "v1"/"v2"

    DSL->>Svc: supports("list_v2")
    Svc-->>DSL: boolean

    DSL->>Svc: buildDataBindings()
    Svc-->>DSL: dataBindings

    DSL-->>Reg: UISchema
    Reg-->>UIAPI: UISchema JSON
    UIAPI-->>Web: Response

    Web->>Web: UiRendererWeb(schema.layout)
    ```