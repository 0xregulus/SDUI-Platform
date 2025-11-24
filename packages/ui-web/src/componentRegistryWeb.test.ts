import { COMPONENT_TYPES } from "@sdui/ui-schema";
import { describe, expect, it } from "vitest";
import { componentRegistryWeb } from "./componentRegistryWeb";

describe("componentRegistryWeb contract", () => {
  it("implements all known component types", () => {
    for (const type of COMPONENT_TYPES) {
      expect(componentRegistryWeb[type]).toBeDefined();
    }
  });
});
