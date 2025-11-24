import { describe, expect, it, vi } from "vitest";
import { UIComponentNode, UserContext } from "@sdui/ui-schema";
import { defineScreen } from "./defineScreen";
import { buildScreenFromDefinition, BuildScreenOptions } from "./buildScreenFromDefinition";
import { ConfigCapabilitiesService } from "../services/capabilities";
import { InMemoryExperimentsService } from "../services/experiments";
import { InMemoryFeatureFlagsService } from "../services/featureFlags";
import { ConfigRolloutMatrixService } from "../services/rollouts";

const baseContext: UserContext = {
  platform: "ios",
  appVersion: "2.0.0",
  locale: "en-US"
};

function options(overrides: Partial<BuildScreenOptions> = {}): BuildScreenOptions {
  return {
    featureFlags: new InMemoryFeatureFlagsService(),
    experiments: new InMemoryExperimentsService(),
    rollouts: new ConfigRolloutMatrixService(),
    capabilities: new ConfigCapabilitiesService({
      list_v2: { ios: { minVersion: "2.1.0" } }
    }),
    ...overrides
  } as BuildScreenOptions;
}

describe("buildScreenFromDefinition capability pruning", () => {
  it("replaces unsupported components and records metrics", async () => {
    const def = defineScreen("test", async ({ c }) => {
      const layout: UIComponentNode = c("screen", {}, [
        c("list_v2", { id: "recent" }),
        c("card", { id: "card" })
      ]);
      return { layout };
    });

    const onUnsupported = vi.fn();

    const schema = await buildScreenFromDefinition(def, baseContext, options({
      metrics: { onUnsupportedComponent: onUnsupported },
      logger: { warn: vi.fn() }
    }));

    const children = schema.layout.children ?? [];
    expect(children[0].type).toBe("banner");
    expect((children[0].props as any).originalType).toBe("list_v2");
    expect(children[1].type).toBe("card");
    expect(schema.meta?.unsupportedComponents).toEqual(["list_v2"]);
    expect(onUnsupported).toHaveBeenCalledWith("list_v2");
  });
});
