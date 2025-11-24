import { ComponentType } from "@sdui/ui-schema";
export type WebComponentRegistry = Partial<Record<ComponentType | string, (props: any) => any>>;
export declare const componentRegistryWeb: WebComponentRegistry;
