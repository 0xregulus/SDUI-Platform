import { describe, expect, it, vi } from "vitest";
import { renderSchema } from "./UiRendererWeb";
import { AnalyticsClient } from "./analytics";

const analytics: AnalyticsClient = {
  track: vi.fn().mockResolvedValue(undefined)
};

describe("UiRendererWeb", () => {
  it("renders unsupported component with fallback", () => {
    const out = renderSchema({
      version: "1.0.0",
      screenId: "x",
      layout: { type: "unknown", children: [] }
    });
    expect(out.component).toBe("Unsupported");
  });

  it("tracks impressions once per component id", () => {
    renderSchema(
      {
        version: "1.0.0",
        screenId: "x",
        layout: {
          type: "screen",
          children: [
            { id: "dup", type: "hero" },
            { id: "dup", type: "hero" }
          ]
        }
      },
      { analytics }
    );
    expect((analytics.track as any).mock.calls.length).toBe(2); // screen + one hero
  });
});
