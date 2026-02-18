import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2, KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const editAgentSchema = z.object({
  full_name: z.string().min(2, "Nama minimal 2 karakter"),
  agent_code: z.string().min(3, "Kode agent minimal 3 karakter"),
  max_approval_amount: z.number().min(0, "Amount harus positif"),
  is_suspended: z.boolean(),
});

type EditAgentForm = z.infer<typeof editAgentSchema>;

interface AgentData {
  id: string;
  user_id: string;
  agent_code: string;
  is_suspended: boolean;
  max_approval_amount: number;
  full_name?: string;
}

interface EditAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: AgentData;
  onSuccess: () => void;
}

export function EditAgentDialog({
  open,
  onOpenChange,
  agent,
  onSuccess,
}: EditAgentDialogProps) {
  const [loading, setLoading] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const { toast } = useToast();

  const form = useForm<EditAgentForm>({
    resolver: zodResolver(editAgentSchema),
    defaultValues: {
      full_name: agent.full_name || "",
      agent_code: agent.agent_code,
      max_approval_amount: agent.max_approval_amount,
      is_suspended: agent.is_suspended,
    },
  });

  useEffect(() => {
    form.reset({
      full_name: agent.full_name || "",
      agent_code: agent.agent_code,
      max_approval_amount: agent.max_approval_amount,
      is_suspended: agent.is_suspended,
    });
  }, [agent, form]);

  const onSubmit = async (data: EditAgentForm) => {
    setLoading(true);
    try {
      // Update agent record
      const { error: agentError } = await supabase
        .from("agents")
        .update({
          agent_code: data.agent_code.toUpperCase(),
          max_approval_amount: data.max_approval_amount,
          is_suspended: data.is_suspended,
        })
        .eq("id", agent.id);

      if (agentError) throw agentError;

      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: data.full_name,
        })
        .eq("user_id", agent.user_id);

      if (profileError) throw profileError;

      toast({
        title: "Berhasil",
        description: "Data agent berhasil diperbarui",
      });

      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Error updating agent:", error);
      toast({
        title: "Error",
        description: error.message || "Gagal memperbarui agent",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setResettingPassword(true);
    try {
      // Get agent email
      const { data: profile } = await supabase
        .from("profiles")
        .select("email")
        .eq("user_id", agent.user_id)
        .single();

      if (!profile?.email) throw new Error("Email tidak ditemukan");

      const { error } = await supabase.auth.resetPasswordForEmail(profile.email, {
        redirectTo: `${window.location.origin}/auth`,
      });

      if (error) throw error;

      toast({
        title: "Email Terkirim",
        description: "Link reset password telah dikirim ke email agent",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Gagal mengirim reset password",
        variant: "destructive",
      });
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Agent</DialogTitle>
          <DialogDescription>
            Perbarui data agent {agent.agent_code}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="agent_code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kode Agent</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="AGT001" 
                      {...field} 
                      className="uppercase"
                      onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="full_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama Lengkap</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="max_approval_amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Limit Approval (Rp)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="10000000" 
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="is_suspended"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Status Suspend</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Agent tidak dapat login jika disuspend
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">Reset Password</p>
                  <p className="text-xs text-muted-foreground">
                    Kirim link reset password ke email agent
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetPassword}
                  disabled={resettingPassword}
                >
                  {resettingPassword ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="mr-2 h-4 w-4" />
                  )}
                  Reset
                </Button>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
