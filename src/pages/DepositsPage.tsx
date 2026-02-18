import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import { TransactionTable } from "@/components/transactions/TransactionTable";
import { TransactionFilters } from "@/components/transactions/TransactionFilters";
import { ArrowDownToLine } from "lucide-react";
import { useDeposits } from "@/hooks/use-api";
import type { Transaction } from "@/lib/api";

export interface TransactionFiltersState {
  status: string;
  dateFrom: string;
  dateTo: string;
  search: string;
}

export default function DepositsPage() {
  const [filters, setFilters] = useState<TransactionFiltersState>({
    status: "all",
    dateFrom: "",
    dateTo: "",
    search: "",
  });
  
  const statusFilter = filters.status !== "all" ? filters.status : undefined;
  const { deposits, loading, refetch } = useDeposits(1, statusFilter);
  
  // Client-side filtering for search and date range
  let filteredTransactions = deposits;
  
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
      <PermissionGuard permission="can_manage_deposits">
        <div className="space-y-6">
          {/* Page header */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <ArrowDownToLine className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Deposit Management</h1>
              <p className="text-muted-foreground">
                Kelola semua permintaan deposit pengguna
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
            type="deposit"
          />
        </div>
      </PermissionGuard>
    </DashboardLayout>
  );
}
