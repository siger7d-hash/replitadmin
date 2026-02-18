import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AgentData {
  id: string;
  user_id: string;
  agent_code: string;
  full_name?: string;
}

interface DeleteAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: AgentData;
  onSuccess: () => void;
}

export function DeleteAgentDialog({
  open,
  onOpenChange,
  agent,
  onSuccess,
}: DeleteAgentDialogProps) {
  const [loading, setLoading] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const { toast } = useToast();

  const expectedText = agent.agent_code;
  const canDelete = confirmText === expectedText;

  const handleDelete = async () => {
    if (!canDelete) return;
    
    setLoading(true);
    try {
      // First unassign all users from this agent
      const { error: unassignError } = await supabase
        .from("profiles")
        .update({ assigned_agent_id: null })
        .eq("assigned_agent_id", agent.id);

      if (unassignError) throw unassignError;

      // Delete user role
      const { error: roleError } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", agent.user_id);

      if (roleError) throw roleError;

      // Delete agent record
      const { error: agentError } = await supabase
        .from("agents")
        .delete()
        .eq("id", agent.id);

      if (agentError) throw agentError;

      toast({
        title: "Agent Dihapus",
        description: `Agent ${agent.agent_code} berhasil dihapus`,
      });

      setConfirmText("");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Error deleting agent:", error);
      toast({
        title: "Error",
        description: error.message || "Gagal menghapus agent",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Hapus Agent {agent.agent_code}?
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-4">
            <p>
              Tindakan ini <strong>tidak dapat dibatalkan</strong>. Agent akan dihapus
              secara permanen dan semua user yang ditugaskan akan di-unassign.
            </p>
            
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-sm font-medium text-destructive">Dampak penghapusan:</p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                <li>• Agent tidak bisa login lagi</li>
                <li>• User yang ditugaskan akan di-unassign</li>
                <li>• Data transaksi tetap tersimpan di audit log</li>
              </ul>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-delete">
                Ketik <span className="font-mono font-bold text-foreground">{expectedText}</span> untuk konfirmasi:
              </Label>
              <Input
                id="confirm-delete"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                placeholder={expectedText}
                className="uppercase"
              />
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setConfirmText("")}>
            Batal
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={!canDelete || loading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Hapus Permanen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
