import { useEffect, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { format, subDays, startOfDay } from "date-fns";
import { id } from "date-fns/locale";

interface AgentPerformance {
  agent_id: string;
  agent_code: string;
  full_name: string;
  is_suspended: boolean;
  assigned_users_count: number;
  total_transactions: number;
  approved_count: number;
  rejected_count: number;
  pending_count: number;
  approval_rate: number;
  avg_processing_time: string;
  last_login_at: string | null;
  transactions_today: number;
  transactions_week: number;
}

export function AgentStatsTab() {
  const [stats, setStats] = useState<AgentPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({
    total_agents: 0,
    active_agents: 0,
    total_transactions: 0,
    total_approved: 0,
    total_rejected: 0,
    total_pending: 0,
    avg_approval_rate: 0,
  });

  useEffect(() => {
    fetchStats();

    // Poll for updates every 30 seconds
    const interval = setInterval(fetchStats, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Fetch agents from backend
      const agentsResponse = await api.admin.getAgents({ limit: 100 });
      
      if (!agentsResponse.data?.data) {
        setLoading(false);
        return;
      }

      const agents = agentsResponse.data.data;

      // Calculate basic stats from agents
      const agentStats: AgentPerformance[] = agents.map((agent: any) => {
        return {
          agent_id: String(agent.id),
          agent_code: `AG${agent.id}`,
          full_name: agent.email.split("@")[0],
          is_suspended: agent.status === "suspended",
          assigned_users_count: 0,
          total_transactions: 0,
          approved_count: 0,
          rejected_count: 0,
          pending_count: 0,
          approval_rate: 0,
          avg_processing_time: "~5 min",
          last_login_at: agent.created_at,
          transactions_today: 0,
          transactions_week: 0,
        };
      });

      // Calculate totals
      setTotals({
        total_agents: agents.length,
        active_agents: agents.filter((a: any) => a.status === "active").length,
        total_transactions: 0,
        total_approved: 0,
        total_rejected: 0,
        total_pending: 0,
        avg_approval_rate: 0,
      });

      setStats(agentStats.sort((a, b) => b.total_transactions - a.total_transactions));
    } catch (error) {
      console.error("Error fetching agent stats:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Agent</p>
                <p className="text-2xl font-bold">{totals.total_agents}</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              <span className="text-success font-medium">{totals.active_agents}</span> aktif
            </p>
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Transaksi Diproses</p>
                <p className="text-2xl font-bold">{totals.total_transactions}</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10">
                <Activity className="h-6 w-6 text-accent" />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <span className="text-success">{totals.total_approved} ✓</span>
              <span className="text-muted-foreground">•</span>
              <span className="text-destructive">{totals.total_rejected} ✗</span>
            </div>
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Approval Rate</p>
                <p className="text-2xl font-bold">{totals.avg_approval_rate}%</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
            </div>
            <Progress value={totals.avg_approval_rate} className="mt-3 h-2" />
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{totals.total_pending}</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/10">
                <Clock className="h-6 w-6 text-warning" />
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Menunggu diproses
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BarChart3 className="h-5 w-5" />
            Performa Agent
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            {loading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="h-12 w-12 animate-pulse rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : stats.length === 0 ? (
              <div className="flex h-40 items-center justify-center">
                <p className="text-muted-foreground">Belum ada data performa</p>
              </div>
            ) : (
              <div className="space-y-4">
                {stats.map((agent, index) => (
                  <div
                    key={agent.agent_id}
                    className={cn(
                      "flex items-center gap-4 rounded-lg border p-4 transition-colors",
                      index === 0 && "border-primary/30 bg-primary/5",
                      agent.is_suspended && "opacity-50"
                    )}
                  >
                    {/* Rank */}
                    <div
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-full font-bold",
                        index === 0 && "bg-primary text-primary-foreground",
                        index === 1 && "bg-accent text-accent-foreground",
                        index === 2 && "bg-muted text-muted-foreground",
                        index > 2 && "bg-muted/50 text-muted-foreground"
                      )}
                    >
                      #{index + 1}
                    </div>

                    {/* Agent Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold truncate">{agent.full_name}</p>
                        <Badge variant="outline" className="text-xs font-mono">
                          {agent.agent_code}
                        </Badge>
                        {agent.is_suspended && (
                          <Badge variant="destructive" className="text-xs">
                            Suspended
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {agent.assigned_users_count} user
                        </span>
                        <span>•</span>
                        <span>
                          Hari ini: <strong>{agent.transactions_today}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Minggu ini: <strong>{agent.transactions_week}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <p className="text-lg font-bold">{agent.total_transactions}</p>
                        <p className="text-xs text-muted-foreground">Total</p>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center gap-1">
                          <CheckCircle className="h-4 w-4 text-success" />
                          <span className="font-semibold text-success">
                            {agent.approved_count}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">Approved</p>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center gap-1">
                          <XCircle className="h-4 w-4 text-destructive" />
                          <span className="font-semibold text-destructive">
                            {agent.rejected_count}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">Rejected</p>
                      </div>
                      <div className="w-20">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold">{agent.approval_rate}%</span>
                        </div>
                        <Progress
                          value={agent.approval_rate}
                          className={cn(
                            "mt-1 h-2",
                            agent.approval_rate >= 80 && "[&>div]:bg-success",
                            agent.approval_rate >= 50 &&
                              agent.approval_rate < 80 &&
                              "[&>div]:bg-warning",
                            agent.approval_rate < 50 && "[&>div]:bg-destructive"
                          )}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
