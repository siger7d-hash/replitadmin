import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  assigned_agent_id: string | null;
}

interface AgentData {
  id: string;
  agent_code: string;
}

interface AssignUsersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: AgentData;
  onSuccess: () => void;
}

export function AssignUsersDialog({
  open,
  onOpenChange,
  agent,
  onSuccess,
}: AssignUsersDialogProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<Profile[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchUsers();
    }
  }, [open, agent.id]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, user_id, full_name, email, assigned_agent_id")
        .order("full_name");

      if (error) throw error;

      setUsers(data || []);
      
      // Pre-select users already assigned to this agent
      const assigned = new Set(
        data?.filter(u => u.assigned_agent_id === agent.id).map(u => u.id) || []
      );
      setSelectedUsers(assigned);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast({
        title: "Error",
        description: "Gagal memuat data user",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = () => {
    const filteredIds = filteredUsers.map(u => u.id);
    const allSelected = filteredIds.every(id => selectedUsers.has(id));
    
    if (allSelected) {
      // Deselect all filtered
      const newSelected = new Set(selectedUsers);
      filteredIds.forEach(id => newSelected.delete(id));
      setSelectedUsers(newSelected);
    } else {
      // Select all filtered
      const newSelected = new Set(selectedUsers);
      filteredIds.forEach(id => newSelected.add(id));
      setSelectedUsers(newSelected);
    }
  };

  const handleToggleUser = (userId: string) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // First, unassign all users from this agent
      const { error: unassignError } = await supabase
        .from("profiles")
        .update({ assigned_agent_id: null })
        .eq("assigned_agent_id", agent.id);

      if (unassignError) throw unassignError;

      // Then assign selected users
      if (selectedUsers.size > 0) {
        const { error: assignError } = await supabase
          .from("profiles")
          .update({ assigned_agent_id: agent.id })
          .in("id", Array.from(selectedUsers));

        if (assignError) throw assignError;
      }

      toast({
        title: "Berhasil",
        description: `${selectedUsers.size} user telah ditugaskan ke agent ${agent.agent_code}`,
      });

      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Error assigning users:", error);
      toast({
        title: "Error",
        description: error.message || "Gagal menyimpan penugasan",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.full_name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Assign Users ke {agent.agent_code}
          </DialogTitle>
          <DialogDescription>
            Pilih user yang akan ditugaskan ke agent ini
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari nama atau email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Select All */}
          <div className="flex items-center justify-between rounded-lg border p-2">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={
                  filteredUsers.length > 0 &&
                  filteredUsers.every(u => selectedUsers.has(u.id))
                }
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm font-medium">Pilih Semua</span>
            </div>
            <Badge variant="secondary">
              {selectedUsers.size} dipilih
            </Badge>
          </div>

          {/* User List */}
          <ScrollArea className="h-[300px] rounded-lg border">
            {loading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex h-full items-center justify-center">
                <p className="text-sm text-muted-foreground">Tidak ada user ditemukan</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted/50 cursor-pointer"
                    onClick={() => handleToggleUser(user.id)}
                  >
                    <Checkbox
                      checked={selectedUsers.has(user.id)}
                      onCheckedChange={() => handleToggleUser(user.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{user.full_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    {user.assigned_agent_id && user.assigned_agent_id !== agent.id && (
                      <Badge variant="outline" className="text-xs">
                        Ditugaskan
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Simpan ({selectedUsers.size})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
