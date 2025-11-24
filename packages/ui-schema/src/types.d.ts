import { ComponentType } from "./componentTypes";
export interface UIComponentNode {
    id?: string;
    type: ComponentType | string;
    props?: Record<string, unknown>;
    data?: {
        source?: string;
    };
    analytics?: {
        screenEvent?: string;
        componentEvent?: string;
    };
    children?: UIComponentNode[];
}
export interface UIDatapointConfig {
    endpoint: string;
    method?: "GET" | "POST";
    headers?: Record<string, string>;
    params?: Record<string, unknown>;
    timeoutMs?: number;
}
export interface UISchema {
    version: string;
    schemaVersion?: string;
    screenId: string;
    trackingId?: string;
    meta?: Record<string, unknown>;
    layout: UIComponentNode;
    dataBindings?: Record<string, UIDatapointConfig>;
    experiments?: Record<string, unknown>;
}
export type Platform = "ios" | "android" | "web";
export interface UserContext {
    userId?: string;
    platform: Platform;
    appVersion: string;
    locale: string;
    country?: string;
    attributes?: Record<string, unknown>;
    segment?: string;
}
