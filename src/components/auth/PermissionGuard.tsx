import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth, AgentPermissions } from "@/contexts/AuthContext";
import { ShieldAlert } from "lucide-react";

interface PermissionGuardProps {
  children: ReactNode;
  /** Permission key required to access this content */
  permission?: keyof AgentPermissions;
  /** If true, only super_admin can access (regardless of permission) */
  adminOnly?: boolean;
  /** Fallback component to show if access denied (default: redirect to dashboard) */
  fallback?: ReactNode;
}

/**
 * Guards content based on user permissions.
 * - Super admins always have access (unless explicitly denied)
 * - Agents need the specific permission to be true
 */
export function PermissionGuard({
  children,
  permission,
  adminOnly = false,
  fallback,
}: PermissionGuardProps) {
  const { role, permissions, loading } = useAuth();

  // Still loading auth state
  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // No role means not authenticated (shouldn't happen if ProtectedRoute is used)
  if (!role) {
    return <Navigate to="/auth" replace />;
  }

  // Admin-only check
  if (adminOnly && role !== "super_admin") {
    console.log("[PermissionGuard] Access denied: admin only route, user role:", role);
    return fallback || <AccessDenied message="Halaman ini hanya dapat diakses oleh Super Admin" />;
  }

  // Super admin always has access to everything (unless adminOnly check failed above)
  if (role === "super_admin") {
    return <>{children}</>;
  }

  // For agents, check specific permission
  if (role === "agent" && permission) {
    const hasPermission = permissions[permission] === true;
    console.log(`[PermissionGuard] Agent permission check: ${permission} = ${hasPermission}`, permissions);
    
    if (!hasPermission) {
      return fallback || <AccessDenied message={`Anda tidak memiliki akses untuk fitur ini. Hubungi Super Admin untuk mengaktifkan permission.`} />;
    }
  }

  return <>{children}</>;
}

function AccessDenied({ message }: { message: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
        <ShieldAlert className="h-8 w-8 text-destructive" />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Akses Ditolak</h2>
        <p className="max-w-md text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
