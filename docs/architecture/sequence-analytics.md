# Sequence Diagram — Analytics on Interaction

```mermaid
sequenceDiagram
    participant User
    participant Web as Web App
    participant Render as UiRendererWeb
    participant Analytics
    participant Backend as Business API

    User->>Web: taps "Send" button
    Web->>Render: onAction()

    Render->>Analytics: track({\n  name: "send_button_click",\n  screenId, trackingId,\n  experiments,\n  componentId: "btn_send"\n})

    Analytics-->>Analytics: send to Segment/Amplitude

    Render->>Backend: POST /api/send (if NAVIGATE/SUBMIT_FORM)
    Backend-->>Render: 200 OK
```