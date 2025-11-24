import { describe, expect, it, vi } from "vitest";
import { componentRegistryWeb } from "./componentRegistryWeb";
import { UISchema } from "@sdui/ui-schema";

const schema: UISchema = {
  version: "1.0.0",
  screenId: "test",
  layout: { type: "screen" }
};

function makeAnalytics() {
  return { track: vi.fn(async () => {}) };
}

describe("componentRegistryWeb analytics wrappers", () => {
  it("tracks button clicks", () => {
    const analytics = makeAnalytics();
    const button = componentRegistryWeb.button as any;
    const element = button({ analytics, schema, componentId: "btn" });
    element.props.onClick();
    expect(analytics.track).toHaveBeenCalledWith(
      expect.objectContaining({ name: "action_click", componentId: "btn" })
    );
  });

  it("tracks form submit", () => {
    const analytics = makeAnalytics();
    const form = componentRegistryWeb.form as any;
    const element = form({ analytics, schema, componentId: "form1" });
    element.props.onSubmit();
    expect(analytics.track).toHaveBeenCalledWith(
      expect.objectContaining({ name: "action_submit", componentId: "form1" })
    );
  });

  it("tracks input blur/change", () => {
    const analytics = makeAnalytics();
    const input = componentRegistryWeb.input as any;
    const element = input({ analytics, schema, componentId: "input1" });
    element.props.onBlur();
    element.props.onChange();
    expect(analytics.track).toHaveBeenCalledWith(
      expect.objectContaining({ name: "action_blur", componentId: "input1" })
    );
    expect(analytics.track).toHaveBeenCalledWith(
      expect.objectContaining({ name: "action_change", componentId: "input1" })
    );
  });
});
