import { describe, expect, it } from "vitest";
import { COMPONENT_TYPES } from "@sdui/ui-schema";
import { capabilitiesMatrix } from "./capabilitiesMatrix";

describe("capabilitiesMatrix", () => {
  it("only contains known component types", () => {
    for (const key of Object.keys(capabilitiesMatrix)) {
      expect(COMPONENT_TYPES).toContain(key);
    }
  });
});
