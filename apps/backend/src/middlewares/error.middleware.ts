// Global error handler
import type { Request, Response, NextFunction } from "express";

export function errorMiddleware(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error(err);
  const status = err?.statusCode ?? 500;
  res.status(status).json({
    message: err?.message ?? "Internal server error",
    ...(process.env.NODE_ENV !== "production" ? { stack: err?.stack } : {}),
  });
}