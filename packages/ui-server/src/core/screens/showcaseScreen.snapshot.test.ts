import { describe, expect, it } from "vitest";
import { showcaseScreenDefinition } from "./showcaseScreen";
import { buildScreenFromDefinition } from "../../dsl/buildScreenFromDefinition";
import { UserContext } from "@sdui/ui-schema";
import { InMemoryFeatureFlagsService } from "../../services/featureFlags";
import { InMemoryExperimentsService } from "../../services/experiments";
import { ConfigRolloutMatrixService } from "../../services/rollouts";
import { ConfigCapabilitiesService } from "../../services/capabilities";

const context: UserContext = {
    platform: "web",
    appVersion: "1.0.0",
    locale: "en-US"
};

const options = {
    featureFlags: new InMemoryFeatureFlagsService(),
    experiments: new InMemoryExperimentsService(),
    rollouts: new ConfigRolloutMatrixService({}),
    capabilities: new ConfigCapabilitiesService({})
};

describe("showcaseScreen", () => {
    it("matches snapshot", async () => {
        const schema = await buildScreenFromDefinition(showcaseScreenDefinition, context, options);
        expect(schema).toMatchSnapshot();
    });
});
