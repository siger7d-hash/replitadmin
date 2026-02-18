import { z } from "zod";

export interface ApiResponse<T = unknown> {
  data?: T;
  message?: string;
  error?: string | Record<string, unknown>;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface Transaction {
  id: string;
  user_id: number;
  type: "deposit" | "withdrawal";
  amount: number;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  updated_at: string;
  approved_by?: string;
  rejection_reason?: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  phone?: string;
  balance: number;
  status: "active" | "suspended" | "deleted";
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: string;
  email: string;
  role: "super_admin" | "agent" | "operator";
  status: "active" | "suspended";
  permissions?: Record<string, boolean>;
  created_at: string;
  updated_at: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5005/api";

async function apiCall<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const token = localStorage.getItem("auth_token");
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem("auth_token");
      if (!window.location.pathname.startsWith("/auth")) {
        window.location.href = "/auth";
      }
    }
    const data = await response.json();
    return data;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Network error" };
  }
}

export const auth = {
  login: async (email: string, password: string): Promise<ApiResponse<{ token: string; agent: Agent }>> => {
    const response = await apiCall<{ token: string; agent: Agent }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (response.data?.token) {
      localStorage.setItem("auth_token", response.data.token);
    }
    return response;
  },
  me: async (): Promise<ApiResponse<Agent>> => apiCall<Agent>("/auth/me"),
};

export const transactions = {
  getDeposits: async (filters?: any) => apiCall<{ data: Transaction[] }>("/transactions/deposits"),
  getWithdrawals: async (filters?: any) => apiCall<{ data: Transaction[] }>("/transactions/withdrawals"),
  getTransaction: async (id: string) => apiCall<Transaction>(`/transactions/${id}`),
  approve: async (id: string, notes?: string) => apiCall<Transaction>(`/transactions/${id}/approve`, { method: "POST", body: JSON.stringify({ notes }) }),
  reject: async (id: string, reason: string) => apiCall<Transaction>(`/transactions/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }),
  getStats: async () => ({ data: { deposits: { pending: 0, approved: 0, rejected: 0 }, withdrawals: { pending: 0, approved: 0, rejected: 0 } } })
};

export const users = {
  getUsers: async (filters?: any) => {
    const params = new URLSearchParams();
    if (filters?.search) params.append("search", filters.search);
    if (filters?.status) params.append("status", filters.status);
    return apiCall<{ data: User[] }>(`/users?${params}`);
  },
  getUser: async (id: number) => apiCall<User>(`/users/${id}`),
  getTransactions: async (id: number) => apiCall<{ data: Transaction[] }>(`/users/${id}/transactions`),
  suspend: async (id: number, reason: string) => apiCall<User>(`/users/${id}/suspend`, { method: "POST", body: JSON.stringify({ reason }) }),
  unlock: async (id: number) => apiCall<User>(`/users/${id}/unlock`, { method: "POST" }),
};

export const admin = {
  getAgents: async () => apiCall<{ data: Agent[] }>("/admin/agents"),
  getStats: async () => ({ data: { activeUsers: 0, suspendedUsers: 0, pendingTransactions: { count: 0, total: 0 }, totalBalance: 0, activeAgents: 0 } })
};

export const api = { auth, transactions, users, admin };
export default api;
