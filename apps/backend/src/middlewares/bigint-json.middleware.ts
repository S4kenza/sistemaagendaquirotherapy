import type { Request, Response, NextFunction } from "express";

function toJsonSafe(value: any): any {
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (value && typeof value === "object") {
    const out: any = {};
    for (const k of Object.keys(value)) out[k] = toJsonSafe(value[k]);
    return out;
  }
  return value;
}

export function bigintJsonMiddleware(_req: Request, res: Response, next: NextFunction) {
  const old = res.json.bind(res);
  res.json = (body: any) => old(toJsonSafe(body));
  next();
}
