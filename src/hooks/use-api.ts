import { useState, useEffect, useCallback } from "react";
import { api, Transaction, User, Agent, AuditLog } from "@/lib/api";
import { realtime } from "@/lib/realtime";

// ==========================================
// TRANSACTION HOOKS
// ==========================================

export function useDeposits(page: number = 1, status?: string) {
  const [deposits, setDeposits] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  useEffect(() => {
    fetchDeposits();
    try {
      const unsubscribe = realtime.subscribeToTransactions(() => {
        fetchDeposits();
      });
      return () => unsubscribe();
    } catch (err) {
      // realtime not connected yet
      return;
    }
  }, [page, status]);

  const fetchDeposits = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.transactions.getDeposits({
      page,
      limit: 10,
      status: status as any,
    });

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch deposits");
    } else if (response.data?.data) {
      setDeposits(response.data.data);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    }

    setLoading(false);
  }, [page, status]);

  return { deposits, loading, error, pagination, refetch: fetchDeposits };
}

export function useWithdrawals(page: number = 1, status?: string) {
  const [withdrawals, setWithdrawals] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  useEffect(() => {
    fetchWithdrawals();
    try {
      const unsubscribe = realtime.subscribeToTransactions(() => {
        fetchWithdrawals();
      });
      return () => unsubscribe();
    } catch (err) {
      // realtime not connected yet
      return;
    }
  }, [page, status]);

  const fetchWithdrawals = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.transactions.getWithdrawals({
      page,
      limit: 10,
      status: status as any,
    });

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch withdrawals");
    } else if (response.data?.data) {
      setWithdrawals(response.data.data);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    }

    setLoading(false);
  }, [page, status]);

  return { withdrawals, loading, error, pagination, refetch: fetchWithdrawals };
}

export function useTransaction(id: string) {
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTransaction();
  }, [id]);

  const fetchTransaction = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.transactions.getTransaction(id);

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch transaction");
    } else if (response.data) {
      setTransaction(response.data as Transaction);
    }

    setLoading(false);
  }, [id]);

  return { transaction, loading, error, refetch: fetchTransaction };
}

// ==========================================
// USER HOOKS
// ==========================================

export function useUsers(page: number = 1, search?: string, status?: string) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  useEffect(() => {
    fetchUsers();
    try {
      const unsubscribe = realtime.subscribeToUsers(() => {
        fetchUsers();
      });
      return () => unsubscribe();
    } catch (err) {
      // realtime not connected yet
      return;
    }
  }, [page, search, status]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.users.getUsers({
      page,
      limit: 10,
      search,
      status: status as any,
    });

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch users");
    } else if (response.data?.data) {
      setUsers(response.data.data);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    }

    setLoading(false);
  }, [page, search, status]);

  return { users, loading, error, pagination, refetch: fetchUsers };
}

export function useUser(id: number) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchUser();
  }, [id]);

  const fetchUser = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.users.getUser(id);

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch user");
    } else if (response.data) {
      setUser(response.data as User);
    }

    setLoading(false);
  }, [id]);

  return { user, loading, error, refetch: fetchUser };
}

export function useSuspendUser(id: number) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suspend = useCallback(
    async (reason: string) => {
      setLoading(true);
      setError(null);

      const response = await api.users.suspend(id, reason);

      if (response.error) {
        setError(typeof response.error === "string" ? response.error : "Failed to suspend user");
        setLoading(false);
        return false;
      }

      setLoading(false);
      return true;
    },
    [id]
  );

  return { suspend, loading, error };
}

export function useUnlockUser(id: number) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unlock = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.users.unlock(id);

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to unlock user");
      setLoading(false);
      return false;
    }

    setLoading(false);
    return true;
  }, [id]);

  return { unlock, loading, error };
}

// ==========================================
// ADMIN HOOKS
// ==========================================

export function useAgents(page: number = 1, role?: string, status?: string) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  useEffect(() => {
    fetchAgents();
    try {
      const unsubscribe = realtime.subscribeToAgents(() => {
        fetchAgents();
      });
      return () => unsubscribe();
    } catch (err) {
      // realtime not connected yet
      return;
    }
  }, [page, role, status]);

  const fetchAgents = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.admin.getAgents({
      page,
      limit: 10,
      role: role as any,
      status: status as any,
    });

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch agents");
    } else if (response.data?.data) {
      setAgents(response.data.data);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    }

    setLoading(false);
  }, [page, role, status]);

  return { agents, loading, error, pagination, refetch: fetchAgents };
}

export function useCreateAgent() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = useCallback(
    async (data: {
      email: string;
      password: string;
      role: "agent" | "operator";
      permissions?: Record<string, boolean>;
    }) => {
      setLoading(true);
      setError(null);

      const response = await api.admin.createAgent(data);

      if (response.error) {
        setError(typeof response.error === "string" ? response.error : "Failed to create agent");
        setLoading(false);
        return null;
      }

      setLoading(false);
      return response.data as Agent;
    },
    []
  );

  return { create, loading, error };
}

export function useAuditLogs(page: number = 1, actionType?: string) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  useEffect(() => {
    fetchLogs();
    try {
      const unsubscribe = realtime.subscribeToAuditLogs(() => {
        fetchLogs();
      });
      return () => unsubscribe();
    } catch (err) {
      // realtime not connected yet
      return;
    }
  }, [page, actionType]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.admin.getAuditLogs({
      page,
      limit: 10,
      actionType,
    });

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch audit logs");
    } else if (response.data?.data) {
      setLogs(response.data.data);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    }

    setLoading(false);
  }, [page, actionType]);

  return { logs, loading, error, pagination, refetch: fetchLogs };
}

// ==========================================
// STATS HOOKS
// ==========================================

export function useTransactionStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.transactions.getStats();

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch stats");
    } else if (response.data) {
      setStats(response.data);
    }

    setLoading(false);
  }, []);

  return { stats, loading, error };
}

export function useAdminStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    const response = await api.admin.getStats();

    if (response.error) {
      setError(typeof response.error === "string" ? response.error : "Failed to fetch stats");
    } else if (response.data) {
      setStats(response.data);
    }

    setLoading(false);
  }, []);

  return { stats, loading, error };
}

// ==========================================
// TRANSACTION MUTATION HOOKS
// ==========================================

export function useApproveTransaction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const approve = useCallback(
    async (transactionId: string, notes?: string): Promise<boolean> => {
      setLoading(true);
      setError(null);

      try {
        const response = await api.transactions.approve(transactionId, notes);

        if (response.error) {
          setError(
            typeof response.error === "string"
              ? response.error
              : "Failed to approve transaction"
          );
          return false;
        }

        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { approve, loading, error };
}

export function useRejectTransaction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reject = useCallback(
    async (transactionId: string, reason: string): Promise<boolean> => {
      setLoading(true);
      setError(null);

      try {
        const response = await api.transactions.reject(transactionId, reason);

        if (response.error) {
          setError(
            typeof response.error === "string"
              ? response.error
              : "Failed to reject transaction"
          );
          return false;
        }

        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { reject, loading, error };
}
