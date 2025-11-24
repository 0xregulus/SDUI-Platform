import { AnalyticsClient, AnalyticsEvent } from "./analytics";
export declare class ConsoleAnalyticsClient implements AnalyticsClient {
    track(event: AnalyticsEvent): Promise<void>;
}
export declare function trackAction(analytics: AnalyticsClient | undefined, schema: {
    screenId: string;
    trackingId?: string;
    experiments?: Record<string, unknown>;
}, componentId: string, name: string, payload?: Record<string, unknown>): void;
