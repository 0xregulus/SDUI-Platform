import { ComponentType } from "@sdui/ui-schema";
import { UserContext } from "@sdui/ui-schema";
import { gteVersion } from "../utils/version";

export interface CapabilityRule {
  minVersion?: string;
}

export type CapabilityMatrix = Partial<Record<ComponentType | string, Partial<Record<UserContext["platform"], CapabilityRule>>>>;

export interface CapabilitiesService {
  supports(componentType: ComponentType | string, context: UserContext): Promise<boolean>;
}

export class ConfigCapabilitiesService implements CapabilitiesService {
  constructor(private readonly matrix: CapabilityMatrix = {}) {}

  async supports(componentType: ComponentType | string, context: UserContext): Promise<boolean> {
    const platformRules = this.matrix[componentType];
    if (!platformRules) return true;
    const rule = platformRules[context.platform];
    if (!rule) return false;
    if (rule.minVersion && !gteVersion(context.appVersion, rule.minVersion)) return false;
    return true;
  }
}
