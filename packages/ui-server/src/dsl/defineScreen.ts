import { ScreenBuilder, ScreenDefinition } from "./types";

export function defineScreen(id: string, build: ScreenBuilder): ScreenDefinition {
  return { id, build };
}
