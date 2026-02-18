import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Building2, Users, Activity, BarChart3 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AgentList } from "@/components/agents/AgentList";
import { AgentActivityLogs } from "@/components/agents/AgentActivityLogs";
import { AgentStatsTab } from "@/components/agents/AgentStatsTab";

export default function AgentsPage() {
  const [activeTab, setActiveTab] = useState("list");

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page header */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Building2 className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Agent Management</h1>
            <p className="text-muted-foreground">
              Kelola akun Agent, hak akses, dan monitoring aktivitas
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-lg grid-cols-3">
            <TabsTrigger value="list" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Daftar Agent</span>
              <span className="sm:hidden">Agent</span>
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Statistik</span>
              <span className="sm:hidden">Stats</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              <span className="hidden sm:inline">Activity Logs</span>
              <span className="sm:hidden">Logs</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="space-y-6">
            <AgentList />
          </TabsContent>

          <TabsContent value="stats" className="space-y-6">
            <AgentStatsTab />
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <AgentActivityLogs />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
