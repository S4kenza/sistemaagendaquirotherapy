// Pagination helpers
export function parseTake(value: any, def = 50, max = 200) {
  const n = Number(value ?? def);
  if (!Number.isFinite(n) || n <= 0) return def;
  return Math.min(n, max);
}

export function parseSkip(value: any, def = 0) {
  const n = Number(value ?? def);
  if (!Number.isFinite(n) || n < 0) return def;
  return n;
}