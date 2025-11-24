export class ConsoleAnalyticsClient {
    async track(event) {
        // Replace with vendor SDK call (Segment/Amplitude/etc.).
        console.log(JSON.stringify({ level: "info", event: event.name, payload: event }));
    }
}
export function trackAction(analytics, schema, componentId, name, payload) {
    analytics?.track({
        name,
        screenId: schema.screenId,
        trackingId: schema.trackingId,
        experiments: schema.experiments,
        componentId,
        payload
    });
}
