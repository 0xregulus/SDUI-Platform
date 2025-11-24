import { COMPONENT_TYPES } from "@sdui/ui-schema";
import { describe, expect, it } from "vitest";
import { componentRegistryNative } from "./componentRegistryNative";

describe("componentRegistryNative contract", () => {
  it("implements all known component types", () => {
    for (const type of COMPONENT_TYPES) {
      expect(componentRegistryNative[type]).toBeDefined();
    }
  });
});
