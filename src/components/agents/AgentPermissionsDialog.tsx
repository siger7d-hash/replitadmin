import { useState, useEffect } from "react";
import type { Json } from "@/integrations/supabase/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, Shield, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface AgentPermissions {
  can_manage_deposits: boolean;
  can_manage_withdrawals: boolean;
  can_view_profiles: boolean;
  can_view_transaction_history: boolean;
  can_manage_users: boolean;
}

const defaultPermissions: AgentPermissions = {
  can_manage_deposits: false,
  can_manage_withdrawals: false,
  can_view_profiles: false,
  can_view_transaction_history: false,
  can_manage_users: false,
};

const permissionLabels: Record<keyof AgentPermissions, { label: string; description: string }> = {
  can_manage_deposits: {
    label: "Kelola Deposit",
    description: "Approve/reject permintaan deposit",
  },
  can_manage_withdrawals: {
    label: "Kelola Withdrawal",
    description: "Approve/reject permintaan withdrawal",
  },
  can_view_profiles: {
    label: "Lihat Profil User",
    description: "Akses data profil dan saldo user",
  },
  can_view_transaction_history: {
    label: "Lihat Histori Transaksi",
    description: "Akses riwayat transaksi user",
  },
  can_manage_users: {
    label: "Kelola User",
    description: "Buat, edit, lock/unlock user",
  },
};

const roleTemplates = [
  {
    name: "Agent Transaksi",
    description: "Fokus pada pengelolaan transaksi",
    permissions: {
      can_manage_deposits: true,
      can_manage_withdrawals: true,
      can_view_profiles: true,
      can_view_transaction_history: true,
      can_manage_users: false,
    },
  },
  {
    name: "Agent Monitoring",
    description: "Hanya view, tanpa aksi",
    permissions: {
      can_manage_deposits: false,
      can_manage_withdrawals: false,
      can_view_profiles: true,
      can_view_transaction_history: true,
      can_manage_users: false,
    },
  },
  {
    name: "Agent Full Access",
    description: "Akses penuh kecuali admin",
    permissions: {
      can_manage_deposits: true,
      can_manage_withdrawals: true,
      can_view_profiles: true,
      can_view_transaction_history: true,
      can_manage_users: true,
    },
  },
];

interface AgentData {
  id: string;
  user_id: string;
  agent_code: string;
}

interface AgentPermissionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: AgentData;
  onSuccess: () => void;
}

export function AgentPermissionsDialog({
  open,
  onOpenChange,
  agent,
  onSuccess,
}: AgentPermissionsDialogProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permissions, setPermissions] = useState<AgentPermissions>(defaultPermissions);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchPermissions();
    }
  }, [open, agent.user_id]);

  const fetchPermissions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("permissions")
        .eq("user_id", agent.user_id)
        .eq("role", "agent")
        .maybeSingle();

      if (error) throw error;

      if (data?.permissions) {
        const perms = data.permissions as unknown as Partial<AgentPermissions>;
        // Use DB values directly, don't spread defaults
        setPermissions({
          can_manage_deposits: perms.can_manage_deposits ?? false,
          can_manage_withdrawals: perms.can_manage_withdrawals ?? false,
          can_view_profiles: perms.can_view_profiles ?? false,
          can_view_transaction_history: perms.can_view_transaction_history ?? false,
          can_manage_users: perms.can_manage_users ?? false,
        });
      } else {
        setPermissions(defaultPermissions);
      }
    } catch (error) {
      console.error("Error fetching permissions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (key: keyof AgentPermissions) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const applyTemplate = (template: typeof roleTemplates[0]) => {
    setPermissions(template.permissions);
    toast({
      title: "Template Diterapkan",
      description: `Template "${template.name}" berhasil diterapkan`,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("user_roles")
        .update({ permissions: JSON.parse(JSON.stringify(permissions)) as Json })
        .eq("user_id", agent.user_id)
        .eq("role", "agent");

      if (error) throw error;

      toast({
        title: "Berhasil",
        description: "Hak akses agent berhasil diperbarui",
      });

      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Error saving permissions:", error);
      toast({
        title: "Error",
        description: error.message || "Gagal menyimpan hak akses",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Hak Akses {agent.agent_code}
          </DialogTitle>
          <DialogDescription>
            Atur permission granular untuk agent ini
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Role Templates */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Template Akses</Label>
              <div className="grid grid-cols-3 gap-2">
                {roleTemplates.map((template) => (
                  <Button
                    key={template.name}
                    variant="outline"
                    size="sm"
                    className="h-auto flex-col items-start p-3 text-left"
                    onClick={() => applyTemplate(template)}
                  >
                    <span className="font-medium text-xs">{template.name}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {template.description}
                    </span>
                  </Button>
                ))}
              </div>
            </div>

            <Separator />

            {/* Permission Toggles */}
            <div className="space-y-4">
              <Label className="text-sm font-medium">Permissions</Label>
              {(Object.keys(permissions) as (keyof AgentPermissions)[]).map((key) => (
                <div
                  key={key}
                  className={cn(
                    "flex items-center justify-between rounded-lg border p-3 transition-colors",
                    permissions[key] ? "border-primary/30 bg-primary/5" : ""
                  )}
                >
                  <div className="space-y-0.5">
                    <Label className="text-sm font-medium">
                      {permissionLabels[key].label}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {permissionLabels[key].description}
                    </p>
                  </div>
                  <Switch
                    checked={permissions[key]}
                    onCheckedChange={() => handleToggle(key)}
                  />
                </div>
              ))}
            </div>

            {/* Restricted Actions Notice */}
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-sm font-medium text-destructive">Aksi Terbatas</p>
              <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                <li>❌ Tidak bisa membuat Agent baru</li>
                <li>❌ Tidak bisa mengubah konfigurasi sistem</li>
                <li>❌ Tidak bisa mengakses Audit Logs</li>
              </ul>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={handleSave} disabled={saving || loading}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
