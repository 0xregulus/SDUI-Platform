export const COMPONENT_TYPES = [
  "screen",
  "section",
  "hero",
  "hero_compact",
  "button",
  "list",
  "list_v2",
  "tile",
  "banner",
  "card",
  "form",
  "input",
  "bento_grid",
  "bento_grid_item",
  "attract_button",
  "hold_button",
  "loader",
  "currency_transfer",
  "profile_dropdown",
  "toolbar",
  "smooth_tab",
  "smooth_drawer"
] as const;

export type ComponentType = (typeof COMPONENT_TYPES)[number];
