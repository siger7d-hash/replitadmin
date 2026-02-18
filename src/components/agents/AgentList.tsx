import { useEffect, useState } from "react";
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  UserCheck, 
  Settings, 
  MoreHorizontal,
  UserPlus,
  Ban,
  CheckCircle,
  Download,
  Filter,
  KeyRound,
  LogOut,
  RefreshCw
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, Agent } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { CreateAgentDialog } from "./CreateAgentDialog";
import { EditAgentDialog } from "./EditAgentDialog";
import { AssignUsersDialog } from "./AssignUsersDialog";
import { AgentPermissionsDialog } from "./AgentPermissionsDialog";
import { DeleteAgentDialog } from "./DeleteAgentDialog";
import { ForceLogoutDialog } from "./ForceLogoutDialog";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { exportToExcel } from "@/lib/exportUtils";

interface AgentWithStats extends Agent {
  assigned_users_count?: number;
  total_transactions?: number;
  approved_count?: number;
  rejected_count?: number;
}

export function AgentList() {
  const [agents, setAgents] = useState<AgentWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [permissionsDialogOpen, setPermissionsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [forceLogoutDialogOpen, setForceLogoutDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentWithStats | null>(null);
  const [isRealtime, setIsRealtime] = useState(true);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const response = await api.admin.getAgents({
        limit: 100,
      });

      if (response.data) {
        setAgents(response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching agents:", error);
      toast({
        title: "Error",
        description: "Gagal memuat data agent",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();

    // Poll for updates every 10 seconds if realtime is enabled
    let interval: number | undefined;
    if (isRealtime) {
      interval = setInterval(() => {
        fetchAgents();
      }, 10000) as unknown as number;
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRealtime]);

  const toggleSuspend = async (agent: AgentWithStats) => {
    try {
      const newStatus = agent.status === "suspended" ? "active" : "suspended";
      await api.admin.updateAgent(agent.id, { 
        status: newStatus as "active" | "suspended"
      });
      
      toast({
        title: "Berhasil",
        description: `Agent ${newStatus === "suspended" ? "disuspend" : "diaktifkan"} berhasil`,
      });
      fetchAgents();
    } catch (error) {
      toast({
        title: "Error",
        description: "Gagal mengubah status agent",
        variant: "destructive",
      });
    }
  };

  const openDeleteDialog = (agent: AgentWithStats) => {
    setSelectedAgent(agent);
    setDeleteDialogOpen(true);
  };

  const openForceLogoutDialog = (agent: AgentWithStats) => {
    setSelectedAgent(agent);
    setForceLogoutDialogOpen(true);
  };

  const handleExport = () => {
    const exportData = filteredAgents.map(agent => ({
      "ID Agent": agent.id,
      "Email": agent.email,
      "Status": agent.status === "suspended" ? "Suspended" : "Active",
      "Role": agent.role || "N/A",
      "Dibuat": format(new Date(agent.created_at), "dd MMM yyyy", { locale: id }),
    }));

    exportToExcel(exportData, `agents_${format(new Date(), "yyyyMMdd")}`);
    toast({
      title: "Export Berhasil",
      description: "Data agent berhasil diexport ke Excel",
    });
  };

  const filteredAgents = agents.filter((agent) => {
    const matchesSearch = 
      agent.email?.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = 
      statusFilter === "all" || 
      (statusFilter === "active" && agent.status === "active") ||
      (statusFilter === "suspended" && agent.status === "suspended");
    
    return matchesSearch && matchesStatus;
  });

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-lg">Daftar Agent</CardTitle>
            <Badge 
              variant={isRealtime ? "default" : "secondary"} 
              className={cn(
                "text-xs cursor-pointer",
                isRealtime && "bg-success hover:bg-success/80"
              )}
              onClick={() => setIsRealtime(!isRealtime)}
            >
              <RefreshCw className={cn("mr-1 h-3 w-3", isRealtime && "animate-spin")} />
              {isRealtime ? "Live" : "Paused"}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Tambah Agent
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="mb-4 flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari ID, nama, atau email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Filter Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dibuat</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                      {[...Array(6)].map((_, j) => (
                        <TableCell key={j}>
                          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : filteredAgents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center">
                      <p className="text-muted-foreground">Tidak ada data agent</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAgents.map((agent) => (
                    <TableRow key={agent.id}>
                      <TableCell className="font-mono font-medium">
                        #{agent.id}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{agent.email}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {agent.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            agent.status === "suspended" ? "badge-rejected" : "badge-approved"
                          )}
                        >
                          {agent.status === "suspended" ? "Suspended" : "Active"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {format(new Date(agent.created_at), "dd MMM yyyy", { locale: id })}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedAgent(agent);
                                setEditDialogOpen(true);
                              }}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Agent
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedAgent(agent);
                                setPermissionsDialogOpen(true);
                              }}
                            >
                              <Settings className="mr-2 h-4 w-4" />
                              Set Access
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => toggleSuspend(agent)}
                            >
                              {agent.status === "suspended" ? (
                                <>
                                  <CheckCircle className="mr-2 h-4 w-4 text-success" />
                                  <span className="text-success">Activate</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="mr-2 h-4 w-4 text-warning" />
                                  <span className="text-warning">Suspend</span>
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => openDeleteDialog(agent)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Agent
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <CreateAgentDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSuccess={fetchAgents}
      />

      {selectedAgent && (
        <>
          <EditAgentDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            agent={selectedAgent}
            onSuccess={fetchAgents}
          />
          <AssignUsersDialog
            open={assignDialogOpen}
            onOpenChange={setAssignDialogOpen}
            agent={selectedAgent}
            onSuccess={fetchAgents}
          />
          <AgentPermissionsDialog
            open={permissionsDialogOpen}
            onOpenChange={setPermissionsDialogOpen}
            agent={selectedAgent}
            onSuccess={fetchAgents}
          />
          <DeleteAgentDialog
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
            agent={selectedAgent}
            onSuccess={fetchAgents}
          />
          <ForceLogoutDialog
            open={forceLogoutDialogOpen}
            onOpenChange={setForceLogoutDialogOpen}
            agent={selectedAgent}
            onSuccess={fetchAgents}
          />
        </>
      )}
    </>
  );
}
