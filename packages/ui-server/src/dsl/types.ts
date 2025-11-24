import { UISchema, UIComponentNode, UIDatapointConfig, UserContext } from "@sdui/ui-schema";
import { BindingSelector } from "../core/dataBindingsBuilder";

export type ScreenBuilder = (helpers: DSLHelpers) => Promise<Partial<UISchema> & { layout: UIComponentNode }> | (Partial<UISchema> & { layout: UIComponentNode });

export interface ScreenDefinition {
  id: string;
  build: ScreenBuilder;
}

export interface DSLHelpers {
  flag: (name: string, defaultValue?: boolean) => Promise<boolean>;
  experiment: (name: string, defaultVariant: string) => Promise<string>;
  rollout: (name: string, defaultVariant: string) => Promise<string>;
  supports: (componentType: string) => Promise<boolean>;
  bindings: <T extends object>(config: Record<string, BindingSelector<T>>, variants?: Record<string, string>) => Record<string, T>;
  c: (type: string, props?: Record<string, unknown>, children?: UIComponentNode[], data?: UIComponentNode["data"]) => UIComponentNode;
  when: (condition: boolean, node: UIComponentNode | null | undefined) => UIComponentNode | null;
  context: UserContext;
}
