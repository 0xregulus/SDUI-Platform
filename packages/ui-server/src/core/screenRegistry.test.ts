import { describe, expect, it } from "vitest";
import { ScreenRegistry } from "./screenRegistry";
import { homeScreenDefinition } from "./screens/homeScreen";
import { InMemoryFeatureFlagsService } from "../services/featureFlags";
import { InMemoryExperimentsService } from "../services/experiments";
import { ConfigRolloutMatrixService } from "../services/rollouts";
import { ConfigCapabilitiesService } from "../services/capabilities";
import { UserContext } from "@sdui/ui-schema";

const context: UserContext = {
  platform: "web",
  appVersion: "1.0.0",
  locale: "en-US",
  country: "US"
};

describe("ScreenRegistry", () => {
  it("builds a registered screen", async () => {
    const registry = new ScreenRegistry({
      featureFlags: new InMemoryFeatureFlagsService({ flag_home_quick_actions: true }),
      experiments: new InMemoryExperimentsService({ exp_home_hero: "B" }),
      rollouts: new ConfigRolloutMatrixService({
        home_list_layout: [{ variant: "v2", country: "US" }]
      }),
      capabilities: new ConfigCapabilitiesService({
        list_v2: { web: { minVersion: "1.0.0" } }
      })
    });
    registry.register(homeScreenDefinition);

    const schema = await registry.build("home", context);
    expect(schema.screenId).toBe("home");
    expect(schema.layout.type).toBe("screen");
    expect(schema.dataBindings?.RECENT_TRANSACTIONS.endpoint).toBe("/api/transactions/recent_v2");
  });

  it("lists registered screen ids", () => {
    const registry = new ScreenRegistry({
      featureFlags: new InMemoryFeatureFlagsService(),
      experiments: new InMemoryExperimentsService(),
      rollouts: new ConfigRolloutMatrixService({}),
      capabilities: new ConfigCapabilitiesService({})
    });
    registry.register(homeScreenDefinition);
    expect(registry.getIds()).toEqual(["home"]);
  });
});
