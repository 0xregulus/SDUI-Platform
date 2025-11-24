import { RolloutMatrix } from "../services/rollouts";

// Example rollout matrix; replace with config-driven source (db/file) in production.
export const rolloutMatrix: RolloutMatrix = {
  home_list_layout: [
    { variant: "v2", country: "BR", minVersion: "2.1.0" },
    { variant: "v2", segment: "power_user" }
  ],
  hero_variant: [{ variant: "compact", segment: "experimental" }],
  home_shadow_mode: [
    { variant: "shadow", segment: "shadow_mode" },
    { variant: "off", segment: "control" }
  ]
};
