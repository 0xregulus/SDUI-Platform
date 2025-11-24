import { UserContext } from "@sdui/ui-schema";

export interface TargetingHeaders {
  [key: string]: string | undefined;
}

export function buildUserContextFromHeaders(headers: TargetingHeaders): UserContext {
  const platformHeader = headers["x-platform"] ?? headers["platform"];
  const platform = (platformHeader ?? "web").toLowerCase() as UserContext["platform"];

  return {
    userId: headers["x-user-id"],
    platform,
    appVersion: headers["x-app-version"] ?? "0.0.0",
    locale: headers["accept-language"] ?? "en-US",
    country: headers["x-country"],
    segment: headers["x-user-segment"],
    attributes: {}
  };
}
