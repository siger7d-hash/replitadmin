import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Check, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useApproveTransaction, useRejectTransaction } from "@/hooks/use-api";
import type { Transaction } from "@/lib/api";

interface PendingRequestsProps {
  transactions?: Transaction[];
  loading?: boolean;
  onRefresh?: () => void;
}

export function PendingRequests({ transactions = [], loading = false, onRefresh }: PendingRequestsProps) {
  const [processing, setProcessing] = useState<string | null>(null);
  const { toast } = useToast();
  const { approve: approveTransaction } = useApproveTransaction();
  const { reject: rejectTransaction } = useRejectTransaction();

  const pending = transactions.filter((tx) => tx.status === "pending").slice(0, 5);

  const handleAction = async (id: string, action: "approve" | "reject") => {
    setProcessing(id);
    
    let success = false;
    if (action === "approve") {
      success = await approveTransaction(id);
    } else {
      success = await rejectTransaction(id, "Rejected from dashboard");
    }

    if (success) {
      toast({
        title: "Success",
        description: `Transaction ${action}d successfully`,
      });
      onRefresh?.();
    } else {
      toast({
        title: "Error",
        description: `Failed to ${action} transaction`,
        variant: "destructive",
      });
    }

    setProcessing(null);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Pending Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg font-semibold">
          Pending Requests
          {pending.length > 0 && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground animate-pulse-gold">
              {pending.length}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {pending.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
              <Check className="h-6 w-6 text-success" />
            </div>
            <p className="text-muted-foreground">All caught up!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pending.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition-all hover:shadow-soft"
              >
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full",
                    tx.type === "deposit"
                      ? "bg-primary/10 text-primary"
                      : "bg-accent/10 text-accent"
                  )}
                >
                  {tx.type === "deposit" ? (
                    <ArrowDownToLine className="h-5 w-5" />
                  ) : (
                    <ArrowUpFromLine className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium">
                    {tx.username || "Unknown"}
                  </p>
                  <p
                    className={cn(
                      "text-sm font-semibold",
                      tx.type === "deposit" ? "text-primary" : "text-accent"
                    )}
                  >
                    Rp {tx.amount.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-success hover:bg-success/10 hover:text-success"
                    disabled={processing === tx.id}
                    onClick={() => handleAction(tx.id, "approve")}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={processing === tx.id}
                    onClick={() => handleAction(tx.id, "reject")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
