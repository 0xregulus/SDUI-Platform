import { UISchema, UIComponentNode, UserContext } from "@sdui/ui-schema";
import { buildDataBindings, BindingSelector } from "../core/dataBindingsBuilder";
import { CapabilitiesService } from "../services/capabilities";
import { ExperimentsService } from "../services/experiments";
import { FeatureFlagsService } from "../services/featureFlags";
import { RolloutMatrixService } from "../services/rollouts";
import { ScreenDefinition, DSLHelpers } from "./types";

export interface BuildScreenOptions {
  featureFlags: FeatureFlagsService;
  experiments: ExperimentsService;
  rollouts: RolloutMatrixService;
  capabilities: CapabilitiesService;
  metrics?: {
    onUnsupportedComponent?: (type: string) => void;
  };
  logger?: { warn: (message: string, meta?: Record<string, unknown>) => void };
  fallbackComponent?: string;
}

export async function buildScreenFromDefinition(
  definition: ScreenDefinition,
  context: UserContext,
  options: BuildScreenOptions
): Promise<UISchema> {
  const variants: Record<string, string> = {};

  const helpers: DSLHelpers = {
    context,
    flag: async (name: string, defaultValue = false) => {
      try {
        return await options.featureFlags.getFlag(name, context);
      } catch (error) {
        // Fail closed to default value.
        return defaultValue;
      }
    },
    experiment: async (name: string, defaultVariant: string) => {
      try {
        const variant = await options.experiments.getVariant(name, defaultVariant, context);
        variants[name] = variant;
        return variant;
      } catch (error) {
        variants[name] = defaultVariant;
        return defaultVariant;
      }
    },
    rollout: async (name: string, defaultVariant: string) => {
      try {
        const variant = await options.rollouts.resolve(name, defaultVariant, context);
        variants[name] = variant;
        return variant;
      } catch (error) {
        variants[name] = defaultVariant;
        return defaultVariant;
      }
    },
    supports: async (componentType: string) => {
      try {
        return await options.capabilities.supports(componentType, context);
      } catch (error) {
        return false;
      }
    },
    bindings: <T extends object>(
      config: Record<string, BindingSelector<T>>,
      overrideVariants?: Record<string, string>
    ) =>
      buildDataBindings({
        bindings: config,
        variants: overrideVariants ?? variants,
        country: context.country,
        segment: context.segment
      }),
    c: (
      type: string,
      props: Record<string, unknown> = {},
      children: UIComponentNode[] = [],
      data?: UIComponentNode["data"]
    ) => ({
      type,
      props,
      children,
      data
    }),
    when: (condition: boolean, node: UIComponentNode | null | undefined) => (condition ? node ?? null : null)
  };

  const built = await definition.build(helpers);
  const unsupported: string[] = [];
  const prunedLayout = await pruneUnsupportedComponents(built.layout, context, options, unsupported);

  const schema: UISchema = {
    version: built.version ?? "1.0.0",
    schemaVersion: built.schemaVersion ?? built.version ?? "1.0.0",
    screenId: definition.id,
    trackingId: built.trackingId ?? `${definition.id}_${Date.now()}`,
    meta: unsupported.length > 0 ? { ...(built.meta ?? {}), unsupportedComponents: unsupported } : built.meta,
    layout: prunedLayout,
    dataBindings: built.dataBindings,
    experiments: { ...(built.experiments ?? {}), ...variants }
  };

  return schema;
}

async function pruneUnsupportedComponents(
  node: UIComponentNode,
  context: UserContext,
  options: BuildScreenOptions,
  unsupported: string[]
): Promise<UIComponentNode> {
  const children: UIComponentNode[] = [];
  for (const child of node.children ?? []) {
    const maybeChild = await pruneUnsupportedComponents(child, context, options, unsupported);
    if (maybeChild) {
      children.push(maybeChild);
    }
  }

  const supported = await options.capabilities.supports(node.type, context);
  if (!supported) {
    unsupported.push(node.type);
    options.metrics?.onUnsupportedComponent?.(node.type);
    options.logger?.warn?.("unsupported_component", { type: node.type, platform: context.platform });
    const fallbackType = options.fallbackComponent ?? "banner";
    return {
      type: fallbackType,
      props: { message: "Content unavailable on this device", originalType: node.type }
    } as UIComponentNode;
  }

  return { ...node, children };
}
