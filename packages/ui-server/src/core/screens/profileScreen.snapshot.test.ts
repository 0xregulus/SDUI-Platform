import { describe, expect, it } from "vitest";
import { buildScreenFromDefinition } from "../../dsl/buildScreenFromDefinition";
import { profileScreenDefinition } from "./profileScreen";
import { InMemoryFeatureFlagsService } from "../../services/featureFlags";
import { InMemoryExperimentsService } from "../../services/experiments";
import { ConfigRolloutMatrixService } from "../../services/rollouts";
import { ConfigCapabilitiesService } from "../../services/capabilities";
import { UserContext } from "@sdui/ui-schema";

const context: UserContext = {
  platform: "web",
  appVersion: "2.1.0",
  locale: "en-US",
  country: "BR",
  userId: "user-123"
};

describe("profileScreenDefinition snapshot", () => {
  it("matches schema snapshot", async () => {
    const schema = await buildScreenFromDefinition(profileScreenDefinition, context, {
      featureFlags: new InMemoryFeatureFlagsService({ flag_profile_edit: true }),
      experiments: new InMemoryExperimentsService(),
      rollouts: new ConfigRolloutMatrixService(),
      capabilities: new ConfigCapabilitiesService({
        form: { web: { minVersion: "1.0.0" } }
      })
    });
    expect(schema).toMatchSnapshot();
  });
});
