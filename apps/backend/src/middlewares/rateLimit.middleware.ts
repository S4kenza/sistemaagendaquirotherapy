// Rate limit middleware
import type { Request, Response, NextFunction } from "express";

type Bucket = { count: number; resetAt: number };
const memory = new Map<string, Bucket>();

// Simple in-memory limiter (OK para dev). En prod: usa Redis + express-rate-limit.
export function rateLimit(opts?: { windowMs?: number; max?: number }) {
  const windowMs = opts?.windowMs ?? 60_000; // 1 min
  const max = opts?.max ?? 120;

  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();

    const b = memory.get(key);
    if (!b || now > b.resetAt) {
      memory.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    b.count += 1;
    if (b.count > max) {
      const retryAfter = Math.ceil((b.resetAt - now) / 1000);
      res.setHeader("Retry-After", retryAfter.toString());
      return res.status(429).json({ message: "Too many requests" });
    }

    return next();
  };
}