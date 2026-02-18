import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { TransactionChart } from "@/components/dashboard/TransactionChart";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { PendingRequests } from "@/components/dashboard/PendingRequests";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Users,
  Wallet,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { useAdminStats, useDeposits, useWithdrawals } from "@/hooks/use-api";

export default function DashboardPage() {
  const { stats, loading: statsLoading } = useAdminStats();
  const { deposits, loading: depositsLoading, refetch: refetchDeposits } = useDeposits(1);
  const { withdrawals, loading: withdrawalsLoading, refetch: refetchWithdrawals } = useWithdrawals(1);
  const [selectedPeriod, setSelectedPeriod] = useState("month");

  const allTransactions = [...deposits, ...withdrawals].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000000) {
      return `Rp ${(amount / 1000000000).toFixed(1)}M`;
    }
    if (amount >= 1000000) {
      return `Rp ${(amount / 1000000).toFixed(1)}jt`;
    }
    return `Rp ${amount.toLocaleString("id-ID")}`;
  };

  const handleRefresh = () => {
    refetchDeposits();
    refetchWithdrawals();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight lg:text-3xl">Dashboard</h1>
          <p className="text-muted-foreground">
            Overview transaksi dan aktivitas sistem
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 stagger-children">
          <StatCard
            title="Total Deposit"
            value={statsLoading ? "..." : formatCurrency(stats?.deposits?.approved || 0)}
            change="+12.5% dari bulan lalu"
            changeType="positive"
            icon={ArrowDownToLine}
            variant="emerald"
          />
          <StatCard
            title="Total Withdraw"
            value={statsLoading ? "..." : formatCurrency(stats?.withdrawals?.approved || 0)}
            change="+8.2% dari bulan lalu"
            changeType="neutral"
            icon={ArrowUpFromLine}
            variant="gold"
          />
          <StatCard
            title="Pending Requests"
            value={statsLoading ? "..." : (stats?.pendingTransactions?.count || 0).toString()}
            change="Perlu diproses"
            changeType="neutral"
            icon={Wallet}
            variant="info"
          />
          <StatCard
            title="Active Users"
            value={statsLoading ? "..." : (stats?.activeUsers || 0).toString()}
            change="+5 user baru minggu ini"
            changeType="positive"
            icon={Users}
            variant="default"
          />
        </div>

        {/* Charts and widgets */}
        <div className="grid gap-6 lg:grid-cols-3">
          <TransactionChart />
          <PendingRequests 
            transactions={allTransactions} 
            loading={depositsLoading || withdrawalsLoading}
            onRefresh={handleRefresh}
          />
        </div>

        {/* Recent transactions */}
        <div className="grid gap-6 lg:grid-cols-2">
          <RecentTransactions 
            transactions={allTransactions}
            loading={depositsLoading || withdrawalsLoading}
          />
          
          {/* Quick stats */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Ringkasan Hari Ini</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <TrendingUp className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Deposit Hari Ini</p>
                    <p className="text-xl font-bold text-primary">Rp 125jt</p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-accent/20 bg-gradient-to-br from-accent/5 to-accent/10 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                    <TrendingDown className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Withdraw Hari Ini</p>
                    <p className="text-xl font-bold text-accent">Rp 87jt</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
