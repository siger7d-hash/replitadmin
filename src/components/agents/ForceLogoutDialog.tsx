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
import { Loader2, LogOut, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface AgentData {
  id: string;
  user_id: string;
  agent_code: string;
  full_name?: string;
}

interface ForceLogoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: AgentData;
  onSuccess: () => void;
}

export function ForceLogoutDialog({
  open,
  onOpenChange,
  agent,
  onSuccess,
}: ForceLogoutDialogProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const handleForceLogout = async () => {
    setLoading(true);
    try {
      // Delete all sessions for this agent
      const { error: sessionError } = await supabase
        .from("user_sessions")
        .delete()
        .eq("user_id", agent.user_id);

      if (sessionError) throw sessionError;

      // Log the action
      await supabase.from("audit_logs").insert({
        action: "FORCE_LOGOUT",
        entity_type: "agent",
        entity_id: agent.id,
        user_id: user?.id,
        new_data: {
          agent_code: agent.agent_code,
          reason: "Force logout by admin",
        },
      });

      toast({
        title: "Force Logout Berhasil",
        description: `Agent ${agent.agent_code} telah dikeluarkan dari semua sesi`,
      });

      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Error forcing logout:", error);
      toast({
        title: "Error",
        description: error.message || "Gagal melakukan force logout",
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
          <AlertDialogTitle className="flex items-center gap-2 text-warning">
            <LogOut className="h-5 w-5" />
            Force Logout Agent?
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <p>
              Anda akan memaksa <strong>{agent.agent_code}</strong> ({agent.full_name}) 
              keluar dari semua sesi aktif.
            </p>
            
            <div className="rounded-lg border border-warning/30 bg-warning/5 p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-warning mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-warning">Perhatian</p>
                  <p className="text-muted-foreground">
                    Agent akan langsung logout dan perlu login ulang untuk mengakses sistem.
                  </p>
                </div>
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleForceLogout}
            disabled={loading}
            className="bg-warning text-warning-foreground hover:bg-warning/90"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Force Logout
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
