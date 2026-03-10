// Roles middleware
import type { Request, Response, NextFunction } from "express";

export function requireRole(...roles: Array<"USER" | "SECRETARY" | "ADMIN">) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.auth?.role;
    if (!role) return res.status(401).json({ message: "Unauthorized" });
    if (!roles.includes(role)) return res.status(403).json({ message: "Forbidden" });
    next();
  };
}