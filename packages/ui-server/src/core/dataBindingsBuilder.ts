export type BindingSelector<T extends object> = {
  fallback: T;
  byVariant?: Record<string, T>;
  byCountry?: Record<string, T>;
  bySegment?: Record<string, T>;
};

interface BuildBindingsInput<T extends object> {
  bindings: Record<string, BindingSelector<T>>;
  variants?: Record<string, string>;
  country?: string;
  segment?: string;
}

export function buildDataBindings<T extends object>({
  bindings,
  variants = {},
  country,
  segment
}: BuildBindingsInput<T>): Record<string, T> {
  const result: Record<string, T> = {};
  for (const [key, selector] of Object.entries(bindings)) {
    const variantKey = selector.byVariant ? findVariant(selector.byVariant, variants) : undefined;
    const countryMatch = selector.byCountry?.[country ?? ""];
    const segmentMatch = selector.bySegment?.[segment ?? ""];
    result[key] = countryMatch ?? segmentMatch ?? variantKey ?? selector.fallback;
  }
  return result;
}

function findVariant<T>(byVariant: Record<string, T>, variants: Record<string, string>): T | undefined {
  for (const [variantKey, value] of Object.entries(byVariant)) {
    const [name, expectedValue] = variantKey.split(":");
    if (!name || expectedValue === undefined) continue;
    if (variants[name] === expectedValue) return value;
  }
  return undefined;
}
