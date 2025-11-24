import { ComponentType } from "@sdui/ui-schema";
export type NativeComponentRegistry = Partial<Record<ComponentType | string, (props: any) => any>>;
export declare const componentRegistryNative: NativeComponentRegistry;
