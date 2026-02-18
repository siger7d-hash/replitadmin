import { useState, useMemo } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth, AgentPermissions } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  ArrowDownToLine,
  ArrowUpFromLine,
  Users,
  FileText,
  Shield,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface MenuItem {
  icon: typeof LayoutDashboard;
  label: string;
  path: string;
  roles: string[];
  // Permission key for agents - if undefined, always show for that role
  permissionKey?: keyof AgentPermissions;
}

const menuItems: MenuItem[] = [
  { 
    icon: LayoutDashboard, 
    label: "Dashboard", 
    path: "/dashboard", 
    roles: ["super_admin", "agent"] 
  },
  { 
    icon: ArrowDownToLine, 
    label: "Deposit", 
    path: "/deposits", 
    roles: ["super_admin", "agent"],
    permissionKey: "can_manage_deposits"
  },
  { 
    icon: ArrowUpFromLine, 
    label: "Withdraw", 
    path: "/withdrawals", 
    roles: ["super_admin", "agent"],
    permissionKey: "can_manage_withdrawals"
  },
  { 
    icon: Users, 
    label: "Users", 
    path: "/users", 
    roles: ["super_admin", "agent"],
    permissionKey: "can_manage_users"
  },
  { 
    icon: Building2, 
    label: "Agents", 
    path: "/agents", 
    roles: ["super_admin"] 
  },
  { 
    icon: Shield, 
    label: "Audit Trail", 
    path: "/audit-logs", 
    roles: ["super_admin"] 
  },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, role, permissions, signOut } = useAuth();
  const location = useLocation();

  // Filter menu items based on role AND permissions
  const filteredItems = useMemo(() => {
    if (!role) {
      console.log("[Sidebar] No role, returning empty menu");
      return [];
    }

    console.log("[Sidebar] Current role:", role);
    console.log("[Sidebar] Current permissions:", permissions);

    return menuItems.filter((item) => {
      // First check if user's role is allowed for this item
      if (!item.roles.includes(role)) {
        console.log(`[Sidebar] Menu "${item.label}" hidden: role "${role}" not in allowed roles`, item.roles);
        return false;
      }

      // For super_admin, show all items in their role
      if (role === "super_admin") {
        return true;
      }

      // For agents, check permissions if permissionKey is defined
      if (role === "agent" && item.permissionKey) {
        const hasPermission = permissions[item.permissionKey] === true;
        console.log(`[Sidebar] Menu "${item.label}" permission check: ${item.permissionKey} = ${hasPermission}`);
        return hasPermission;
      }

      // If no permissionKey, show the item (e.g., Dashboard)
      return true;
    });
  }, [role, permissions]);

  const userInitials = user?.email?.slice(0, 2).toUpperCase() || "AD";

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
      style={{ background: "var(--gradient-sidebar)" }}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary">
              <Building2 className="h-5 w-5 text-sidebar-primary-foreground" />
            </div>
            <span className="text-lg font-bold text-sidebar-foreground">FinAdmin</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {filteredItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            const linkContent = (
              <NavLink
                to={item.path}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-glow-gold"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );

            return (
              <li key={item.path}>
                {collapsed ? (
                  <Tooltip delayDuration={0}>
                    <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                    <TooltipContent side="right" className="bg-card text-card-foreground">
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  linkContent
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User section */}
      <div className="border-t border-sidebar-border p-3">
        <div
          className={cn(
            "flex items-center gap-3 rounded-lg bg-sidebar-accent p-3",
            collapsed && "justify-center p-2"
          )}
        >
          <Avatar className="h-9 w-9 border-2 border-sidebar-primary">
            <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs">
              {userInitials}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-sm font-medium text-sidebar-foreground">
                {user?.email}
              </p>
              <p className="text-xs capitalize text-sidebar-foreground/70">
                {role?.replace("_", " ")}
              </p>
            </div>
          )}
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-border"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}
