import React, { createContext, useContext, useEffect, useState } from "react";
import { api, Agent } from "@/lib/api";

type UserRole = "super_admin" | "agent" | null;

export interface AgentPermissions {
  can_manage_deposits: boolean;
  can_manage_withdrawals: boolean;
  can_view_profiles: boolean;
  can_view_transaction_history: boolean;
  can_manage_users: boolean;
}

const defaultPermissions: AgentPermissions = {
  can_manage_deposits: false,
  can_manage_withdrawals: false,
  can_view_profiles: false,
  can_view_transaction_history: false,
  can_manage_users: false,
};

interface AuthContextType {
  user: Agent | null;
  role: UserRole;
  permissions: AgentPermissions;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshPermissions: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Agent | null>(null);
  const [role, setRole] = useState<UserRole>(null);
  const [permissions, setPermissions] = useState<AgentPermissions>(defaultPermissions);
  const [loading, setLoading] = useState(true);

  const fetchUserRoleAndPermissions = async (agent: Agent) => {
    const userRole = agent.role as UserRole;
    setRole(userRole);

    if (userRole === "super_admin") {
      setPermissions({
        can_manage_deposits: true,
        can_manage_withdrawals: true,
        can_view_profiles: true,
        can_view_transaction_history: true,
        can_manage_users: true,
      });
    } else if (agent.permissions) {
      setPermissions({
        can_manage_deposits: agent.permissions.can_manage_deposits ?? false,
        can_manage_withdrawals: agent.permissions.can_manage_withdrawals ?? false,
        can_view_profiles: agent.permissions.can_view_profiles ?? false,
        can_view_transaction_history: agent.permissions.can_view_transaction_history ?? false,
        can_manage_users: agent.permissions.can_manage_users ?? false,
      });
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem("auth_token");
      if (!token) {
        setLoading(false);
        return;
      }

      const response = await api.auth.me();
      if (response.data) {
        setUser(response.data);
        fetchUserRoleAndPermissions(response.data);
      } else {
        localStorage.removeItem("auth_token");
      }
      setLoading(false);
    };

    checkSession();
  }, []);

  const signIn = async (email: string, password: string) => {
    const response = await api.auth.login(email, password);
    if (response.data) {
      localStorage.setItem("auth_token", response.data.token);
      setUser(response.data.agent);
      fetchUserRoleAndPermissions(response.data.agent);
      return { error: null };
    }
    return { error: new Error(typeof response.error === 'string' ? response.error : "Login failed") };
  };

  const signOut = async () => {
    localStorage.removeItem("auth_token");
    setUser(null);
    setRole(null);
    setPermissions(defaultPermissions);
  };

  const refreshPermissions = async () => {
    if (user) {
      const resp = await api.auth.me();
      if (resp.data) fetchUserRoleAndPermissions(resp.data);
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, permissions, loading, signIn, signOut, refreshPermissions }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
