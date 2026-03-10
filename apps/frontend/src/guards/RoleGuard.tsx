// Role guard
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import type { UserRole } from "../types/api.types";

export default function RoleGuard({ allow }: { allow: UserRole[] }) {
  const role = useAuthStore((s) => s.user?.role ?? null);

  if (!role) return <Navigate to="/login" replace />;
  if (!allow.includes(role)) return <Navigate to="/app" replace />;

  return <Outlet />;
}