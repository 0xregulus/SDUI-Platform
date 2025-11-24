import { describe, expect, it, vi } from "vitest";
import { renderSchema, resolveDataBindings } from "./UiRendererWeb";
import { UISchema } from "@sdui/ui-schema";

describe("UiRendererWeb data bindings", () => {
  it("passes resolved data to components", () => {
    const impl = vi.fn();
    const schema: UISchema = {
      version: "1.0.0",
      screenId: "test",
      layout: {
        type: "custom",
        data: { source: "PRIMARY" }
      },
      dataBindings: {
        PRIMARY: { endpoint: "/api" }
      }
    };

    renderSchema(schema, { registry: { custom: impl }, data: { PRIMARY: { items: [1, 2] } } });

    expect(impl).toHaveBeenCalledWith(
      expect.objectContaining({ data: { items: [1, 2] }, children: undefined, componentId: "custom" })
    );
  });

  it("resolves data bindings via fetcher", async () => {
    const schema: UISchema = {
      version: "1.0.0",
      screenId: "test",
      layout: { type: "screen" },
      dataBindings: {
        PRIMARY: { endpoint: "/api/primary" },
        SECONDARY: { endpoint: "/api/secondary" }
      }
    };

    const fetcher = vi.fn(async (config) => ({ endpoint: config.endpoint }));

    const { data, errors } = await resolveDataBindings(schema, fetcher);

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(data.PRIMARY).toEqual({ endpoint: "/api/primary" });
    expect(errors).toEqual({});
  });
});
