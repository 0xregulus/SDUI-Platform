import { UserContext } from "@sdui/ui-schema";

export interface RolloutRule {
  variant: string;
  country?: string;
  segment?: string;
  minVersion?: string;
}

export interface RolloutMatrix {
  [rolloutName: string]: RolloutRule[];
}

export interface RolloutMatrixService {
  resolve(rolloutName: string, defaultVariant: string, context: UserContext): Promise<string>;
}

export class ConfigRolloutMatrixService implements RolloutMatrixService {
  constructor(private readonly matrix: RolloutMatrix = {}) {}

  async resolve(rolloutName: string, defaultVariant: string, context: UserContext): Promise<string> {
    const rules = this.matrix[rolloutName];
    if (!rules) return defaultVariant;
    const match = rules.find((rule) => {
      if (rule.country && rule.country !== context.country) return false;
      if (rule.segment && rule.segment !== context.segment) return false;
      if (rule.minVersion && context.appVersion.localeCompare(rule.minVersion, undefined, { numeric: true }) < 0) {
        return false;
      }
      return true;
    });
    return match?.variant ?? defaultVariant;
  }
}
