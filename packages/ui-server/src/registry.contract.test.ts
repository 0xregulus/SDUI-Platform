import { beforeAll, describe, expect, it } from "vitest";
import { componentRegistryWeb } from "../../ui-web/src/componentRegistryWeb";
import { componentRegistryNative } from "../../ui-native/src/componentRegistryNative";
import { UIComponentNode, UserContext } from "@sdui/ui-schema";
import { homeScreenDefinition } from "./core/screens/homeScreen";
import { profileScreenDefinition } from "./core/screens/profileScreen";
import { showcaseScreenDefinition } from "./core/screens/showcaseScreen";
import { buildScreenFromDefinition } from "./dsl/buildScreenFromDefinition";
import { ConfigCapabilitiesService } from "./services/capabilities";
import { ConfigRolloutMatrixService } from "./services/rollouts";
import { InMemoryExperimentsService } from "./services/experiments";
import { InMemoryFeatureFlagsService } from "./services/featureFlags";

function collectTypes(node: UIComponentNode, set: Set<string>) {
  set.add(node.type);
  node.children?.forEach((child) => collectTypes(child, set));
}

describe("component registry coverage", () => {
  const definitions = [homeScreenDefinition, profileScreenDefinition, showcaseScreenDefinition];
  const componentTypes = new Set<string>();
  const context: UserContext = { platform: "web", appVersion: "1.0.0", locale: "en-US" };

  beforeAll(async () => {
    for (const definition of definitions) {
      const schema = await buildScreenFromDefinition(definition, context, {
        featureFlags: new InMemoryFeatureFlagsService(),
        experiments: new InMemoryExperimentsService(),
        rollouts: new ConfigRolloutMatrixService(),
        capabilities: new ConfigCapabilitiesService()
      });
      collectTypes(schema.layout, componentTypes);
    }
  });

  it("has web implementations for all schema component types", () => {
    const missing = Array.from(componentTypes).filter((type) => !componentRegistryWeb[type]);
    expect(missing).toEqual([]);
  });

  it("has native implementations for all schema component types", () => {
    const missing = Array.from(componentTypes).filter((type) => !componentRegistryNative[type]);
    expect(missing).toEqual([]);
  });
});
