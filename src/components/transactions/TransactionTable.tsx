import { useState } from "react";
import { Check, X, Eye, Clock, CheckCircle2, XCircle, Loader2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useApproveTransaction, useRejectTransaction } from "@/hooks/use-api";
import { cn } from "@/lib/utils";
import { exportToCSV, exportToExcel, exportToPDF, formatTransactionsForExport } from "@/lib/exportUtils";
import type { Transaction } from "@/lib/api";

interface TransactionTableProps {
  transactions: Transaction[];
  loading: boolean;
  onRefresh: () => void;
  type: "deposit" | "withdraw";
}

export function TransactionTable({
  transactions,
  loading,
  onRefresh,
  type,
}: TransactionTableProps) {
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | "view" | null>(null);
  const [reason, setReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkActionType, setBulkActionType] = useState<"approve" | "reject" | null>(null);
  const [bulkReason, setBulkReason] = useState("");
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const { toast } = useToast();
  const { approve: approveTransaction } = useApproveTransaction();
  const { reject: rejectTransaction } = useRejectTransaction();

  const pendingTransactions = transactions.filter((tx) => tx.status === "pending");

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(pendingTransactions.map((tx) => tx.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkAction = async () => {
    if (selectedIds.size === 0 || !bulkActionType) return;

    setBulkProcessing(true);
    const selectedTransactions = transactions.filter((tx) => selectedIds.has(tx.id));
    let successCount = 0;
    let failCount = 0;

    for (const tx of selectedTransactions) {
      if (tx.status !== "pending") continue;

      let success = false;
      if (bulkActionType === "approve") {
        success = await approveTransaction(tx.id);
      } else {
        success = await rejectTransaction(tx.id, bulkReason);
      }

      if (success) {
        successCount++;
      } else {
        failCount++;
      }
    }

    toast({
      title: "Bulk Action Complete",
      description: `${successCount} transactions ${bulkActionType === "approve" ? "approved" : "rejected"}${failCount > 0 ? `, ${failCount} failed` : ""}`,
    });

    setBulkProcessing(false);
    setBulkActionType(null);
    setBulkReason("");
    setSelectedIds(new Set());
    onRefresh();
  };

  const handleAction = async () => {
    if (!selectedTx || !actionType || actionType === "view") return;

    setProcessing(true);

    let success = false;
    if (actionType === "approve") {
      success = await approveTransaction(selectedTx.id);
    } else {
      success = await rejectTransaction(selectedTx.id, reason);
    }

    if (success) {
      toast({
        title: "Success",
        description: `Transaction ${actionType === "approve" ? "approved" : "rejected"} successfully`,
      });
      setSelectedTx(null);
      setActionType(null);
      setReason("");
      onRefresh();
    } else {
      toast({
        title: "Error",
        description: `Failed to ${actionType} transaction`,
        variant: "destructive",
      });
    }

    setProcessing(false);
  };

  const handleExport = (format: "csv" | "excel" | "pdf") => {
    const exportData = formatTransactionsForExport(
      transactions.map((tx) => ({
        id: tx.id,
        user: tx.username || "Unknown",
        email: tx.email || "",
        type: tx.type,
        amount: tx.amount,
        status: tx.status,
        date: tx.created_at,
        processedAt: tx.updated_at || undefined,
      }))
    );

    const filename = `${type}-transactions-${new Date().toISOString().split("T")[0]}`;
    const title = `${type === "deposit" ? "Deposit" : "Withdrawal"} Transactions Report`;

    switch (format) {
      case "csv":
        exportToCSV(exportData, filename);
        break;
      case "excel":
        exportToExcel(exportData, filename, `${type} Transactions`);
        break;
      case "pdf":
        exportToPDF(exportData, filename, title);
        break;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "approved":
        return <CheckCircle2 className="h-4 w-4" />;
      case "rejected":
        return <XCircle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-base font-medium">
            {selectedIds.size > 0 ? (
              <span className="text-primary">{selectedIds.size} selected</span>
            ) : (
              `${transactions.length} Transactions`
            )}
          </CardTitle>
          <div className="flex gap-2">
            {selectedIds.size > 0 && (
              <>
                <Button
                  size="sm"
                  className="bg-success hover:bg-success/90"
                  onClick={() => setBulkActionType("approve")}
                >
                  <Check className="mr-2 h-4 w-4" />
                  Approve ({selectedIds.size})
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setBulkActionType("reject")}
                >
                  <X className="mr-2 h-4 w-4" />
                  Reject ({selectedIds.size})
                </Button>
              </>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleExport("csv")}>
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport("excel")}>
                  Export Excel
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport("pdf")}>
                  Export PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-lg border-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        pendingTransactions.length > 0 &&
                        pendingTransactions.every((tx) => selectedIds.has(tx.id))
                      }
                      onCheckedChange={handleSelectAll}
                      disabled={pendingTransactions.length === 0}
                    />
                  </TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                      {[...Array(6)].map((_, j) => (
                        <TableCell key={j}>
                          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center">
                      <p className="text-muted-foreground">
                        Tidak ada transaksi {type}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(tx.id)}
                          onCheckedChange={(checked) =>
                            handleSelectOne(tx.id, checked as boolean)
                          }
                          disabled={tx.status !== "pending"}
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{tx.username || "Unknown"}</p>
                          <p className="text-xs text-muted-foreground">
                            {tx.email}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "font-semibold",
                            type === "deposit" ? "text-primary" : "text-accent"
                          )}
                        >
                          Rp {tx.amount.toLocaleString("id-ID")}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1 capitalize",
                            tx.status === "pending" && "badge-pending",
                            tx.status === "approved" && "badge-approved",
                            tx.status === "rejected" && "badge-rejected"
                          )}
                        >
                          {getStatusIcon(tx.status)}
                          {tx.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>
                            {new Date(tx.created_at).toLocaleDateString("id-ID")}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(tx.created_at).toLocaleTimeString("id-ID")}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setSelectedTx(tx);
                              setActionType("view");
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {tx.status === "pending" && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-success hover:bg-success/10 hover:text-success"
                                onClick={() => {
                                  setSelectedTx(tx);
                                  setActionType("approve");
                                }}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => {
                                  setSelectedTx(tx);
                                  setActionType("reject");
                                }}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Single Action Dialog */}
      <Dialog
        open={!!selectedTx && !!actionType}
        onOpenChange={() => {
          setSelectedTx(null);
          setActionType(null);
          setReason("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "view"
                ? "Detail Transaksi"
                : actionType === "approve"
                ? "Konfirmasi Approve"
                : "Konfirmasi Reject"}
            </DialogTitle>
            {actionType !== "view" && (
              <DialogDescription>
                {actionType === "approve"
                  ? `Anda akan menyetujui ${type} sebesar Rp ${selectedTx?.amount.toLocaleString("id-ID")}`
                  : `Anda akan menolak ${type} sebesar Rp ${selectedTx?.amount.toLocaleString("id-ID")}`}
              </DialogDescription>
            )}
          </DialogHeader>

          {actionType === "view" && selectedTx && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">User</p>
                  <p className="font-medium">{selectedTx.profiles?.full_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedTx.profiles?.email}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Amount</p>
                  <p className="font-semibold text-primary">
                    Rp {selectedTx.amount.toLocaleString("id-ID")}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "gap-1 capitalize",
                      selectedTx.status === "pending" && "badge-pending",
                      selectedTx.status === "approved" && "badge-approved",
                      selectedTx.status === "rejected" && "badge-rejected"
                    )}
                  >
                    {getStatusIcon(selectedTx.status)}
                    {selectedTx.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-muted-foreground">Bank</p>
                  <p className="font-medium">{selectedTx.bank_name || "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Account</p>
                  <p className="font-medium">{selectedTx.account_number || "-"}</p>
                </div>
                {selectedTx.notes && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Notes</p>
                    <p className="font-medium">{selectedTx.notes}</p>
                  </div>
                )}
                {selectedTx.rejection_reason && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Rejection Reason</p>
                    <p className="font-medium text-destructive">
                      {selectedTx.rejection_reason}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {actionType === "reject" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Alasan Penolakan</label>
              <Textarea
                placeholder="Masukkan alasan penolakan..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          )}

          {actionType !== "view" && (
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedTx(null);
                  setActionType(null);
                  setReason("");
                }}
              >
                Batal
              </Button>
              <Button
                onClick={handleAction}
                disabled={processing}
                className={cn(
                  actionType === "approve" && "bg-success hover:bg-success/90",
                  actionType === "reject" && "bg-destructive hover:bg-destructive/90"
                )}
              >
                {processing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : actionType === "approve" ? (
                  <Check className="mr-2 h-4 w-4" />
                ) : (
                  <X className="mr-2 h-4 w-4" />
                )}
                {actionType === "approve" ? "Approve" : "Reject"}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      {/* Bulk Action Dialog */}
      <Dialog
        open={!!bulkActionType}
        onOpenChange={() => {
          setBulkActionType(null);
          setBulkReason("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Bulk {bulkActionType === "approve" ? "Approve" : "Reject"}
            </DialogTitle>
            <DialogDescription>
              Anda akan {bulkActionType === "approve" ? "menyetujui" : "menolak"}{" "}
              {selectedIds.size} transaksi sekaligus.
            </DialogDescription>
          </DialogHeader>

          {bulkActionType === "reject" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Alasan Penolakan (Opsional)</label>
              <Textarea
                placeholder="Masukkan alasan penolakan untuk semua transaksi..."
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
              />
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setBulkActionType(null);
                setBulkReason("");
              }}
            >
              Batal
            </Button>
            <Button
              onClick={handleBulkAction}
              disabled={bulkProcessing}
              className={cn(
                bulkActionType === "approve" && "bg-success hover:bg-success/90",
                bulkActionType === "reject" && "bg-destructive hover:bg-destructive/90"
              )}
            >
              {bulkProcessing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : bulkActionType === "approve" ? (
                <Check className="mr-2 h-4 w-4" />
              ) : (
                <X className="mr-2 h-4 w-4" />
              )}
              {bulkActionType === "approve" ? "Approve All" : "Reject All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
