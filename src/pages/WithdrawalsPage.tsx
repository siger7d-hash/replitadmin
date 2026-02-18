import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import { TransactionTable } from "@/components/transactions/TransactionTable";
import { TransactionFilters } from "@/components/transactions/TransactionFilters";
import { ArrowUpFromLine } from "lucide-react";
import { useWithdrawals } from "@/hooks/use-api";
import type { TransactionFiltersState } from "./DepositsPage";

export default function WithdrawalsPage() {
  const [filters, setFilters] = useState<TransactionFiltersState>({
    status: "all",
    dateFrom: "",
    dateTo: "",
    search: "",
  });
  
  const statusFilter = filters.status !== "all" ? filters.status : undefined;
  const { withdrawals, loading, refetch } = useWithdrawals(1, statusFilter);
  
  // Client-side filtering for search and date range
  let filteredTransactions = withdrawals;
  
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    filteredTransactions = filteredTransactions.filter(
      (tx) =>
        tx.username?.toLowerCase().includes(searchLower) ||
        tx.email?.toLowerCase().includes(searchLower)
    );
  }
  
  if (filters.dateFrom) {
    const dateFrom = new Date(filters.dateFrom);
    filteredTransactions = filteredTransactions.filter(
      (tx) => new Date(tx.created_at) >= dateFrom
    );
  }
  
  if (filters.dateTo) {
    const dateTo = new Date(filters.dateTo + "T23:59:59");
    filteredTransactions = filteredTransactions.filter(
      (tx) => new Date(tx.created_at) <= dateTo
    );
  }

  return (
    <DashboardLayout>
      <PermissionGuard permission="can_manage_withdrawals">
        <div className="space-y-6">
          {/* Page header */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
              <ArrowUpFromLine className="h-5 w-5 text-accent" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Withdrawal Management</h1>
              <p className="text-muted-foreground">
                Kelola semua permintaan withdrawal pengguna
              </p>
            </div>
          </div>

          {/* Filters */}
          <TransactionFilters filters={filters} setFilters={setFilters} />

          {/* Table */}
          <TransactionTable
            transactions={filteredTransactions}
            loading={loading}
            onRefresh={refetch}
            type="withdraw"
          />
        </div>
      </PermissionGuard>
    </DashboardLayout>
  );
}
