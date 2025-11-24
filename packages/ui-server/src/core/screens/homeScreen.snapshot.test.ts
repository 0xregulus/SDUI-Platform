import { describe, expect, it } from "vitest";
import { buildScreenFromDefinition } from "../../dsl/buildScreenFromDefinition";
import { homeScreenDefinition } from "./homeScreen";
import { InMemoryFeatureFlagsService } from "../../services/featureFlags";
import { InMemoryExperimentsService } from "../../services/experiments";
import { ConfigRolloutMatrixService } from "../../services/rollouts";
import { ConfigCapabilitiesService } from "../../services/capabilities";
import { UserContext } from "@sdui/ui-schema";

const context: UserContext = {
  platform: "web",
  appVersion: "2.1.0",
  locale: "en-US",
  country: "BR"
};

describe("homeScreenDefinition snapshot", () => {
  it("matches schema snapshot", async () => {
    const schema = await buildScreenFromDefinition(homeScreenDefinition, context, {
      featureFlags: new InMemoryFeatureFlagsService({ flag_home_quick_actions: true }),
      experiments: new InMemoryExperimentsService({ exp_home_hero: "B" }),
      rollouts: new ConfigRolloutMatrixService({
        home_list_layout: [{ variant: "v2", country: "BR" }]
      }),
      capabilities: new ConfigCapabilitiesService({
        list_v2: { web: { minVersion: "2.0.0" } }
      })
    });
    expect(schema).toMatchSnapshot();
  });
});
