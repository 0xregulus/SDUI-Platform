export function gteVersion(actual: string, target: string): boolean {
  const a = normalize(actual);
  const b = normalize(target);
  for (let i = 0; i < 3; i += 1) {
    const diff = a[i] - b[i];
    if (diff !== 0) return diff > 0;
  }
  return true;
}

function normalize(value: string): [number, number, number] {
  const parts = value.split(".").map((v) => Number.parseInt(v, 10));
  return [
    Number.isFinite(parts[0]) ? parts[0] : 0,
    Number.isFinite(parts[1]) ? parts[1] : 0,
    Number.isFinite(parts[2]) ? parts[2] : 0
  ];
}
