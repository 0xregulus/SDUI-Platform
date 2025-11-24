import { AnalyticsClient, AnalyticsEvent } from "./analytics";

export class ConsoleAnalyticsClient implements AnalyticsClient {
  async track(event: AnalyticsEvent): Promise<void> {
    // Replace with vendor SDK call (Segment/Amplitude/etc.).
    console.log(JSON.stringify({ level: "info", event: event.name, payload: event }));
  }
}

export function trackAction(
  analytics: AnalyticsClient | undefined,
  schema: { screenId: string; trackingId?: string; experiments?: Record<string, unknown> },
  componentId: string,
  name: string,
  payload?: Record<string, unknown>
) {
  analytics?.track({
    name,
    screenId: schema.screenId,
    trackingId: schema.trackingId,
    experiments: schema.experiments,
    componentId,
    payload
  });
}
