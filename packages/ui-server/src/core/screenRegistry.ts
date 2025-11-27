import { UISchema, UserContext } from "@sdui/ui-schema";
import { buildScreenFromDefinition, BuildScreenOptions } from "../dsl/buildScreenFromDefinition";
import { ScreenDefinition } from "../dsl/types";

export class ScreenRegistry {
  private readonly definitions = new Map<string, ScreenDefinition>();

  constructor(private readonly options: BuildScreenOptions) { }

  register(definition: ScreenDefinition) {
    this.definitions.set(definition.id, definition);
  }

  get(screenId: string): ScreenDefinition | undefined {
    return this.definitions.get(screenId);
  }

  getIds(): string[] {
    return Array.from(this.definitions.keys());
  }

  async build(screenId: string, context: UserContext, options?: Partial<BuildScreenOptions>): Promise<UISchema> {
    const definition = this.get(screenId);
    if (!definition) {
      throw new Error(`Screen ${screenId} is not registered`);
    }
    return buildScreenFromDefinition(definition, context, { ...this.options, ...options });
  }
}
