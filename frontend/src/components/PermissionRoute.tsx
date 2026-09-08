import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Permission } from "../lib/types";

export default function PermissionRoute({ permission, children }: { permission: Permission; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user?.permissions.includes(permission)) return <Navigate to="/admin/profile" replace />;
  return <>{children}</>;
}
