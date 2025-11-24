export interface AnalyticsEvent {
    name: string;
    screenId: string;
    trackingId?: string;
    experiments?: Record<string, unknown>;
    componentId?: string;
    payload?: Record<string, unknown>;
}
export interface AnalyticsClient {
    track(event: AnalyticsEvent): Promise<void>;
}
