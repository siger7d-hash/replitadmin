import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import { Users, Search, Lock, Unlock, Eye } from "lucide-react";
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
import { useUsers, useSuspendUser, useUnlockUser } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { api, type Transaction, type User } from "@/lib/api";

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const { users, loading, refetch } = useUsers(1, search, undefined);
  const { toast } = useToast();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userTransactions, setUserTransactions] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(false);

  const handleViewUser = async (user: User) => {
    setSelectedUser(user);
    setTxLoading(true);
    try {
      const response = await api.users.getTransactions(user.id, { limit: 10 });
      if (response.data?.data) {
        setUserTransactions(response.data.data);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Gagal memuat history transaksi",
        variant: "destructive",
      });
    } finally {
      setTxLoading(false);
    }
  };

  const handleSuspend = async (userId: number) => {
    const { suspend } = useSuspendUser(userId);
    const success = await suspend("Suspended by admin");
    if (success) {
      toast({
        title: "Success",
        description: "User suspended successfully",
      });
      refetch();
    } else {
      toast({
        title: "Error",
        description: "Failed to suspend user",
        variant: "destructive",
      });
    }
  };

  const handleUnlock = async (userId: number) => {
    const { unlock } = useUnlockUser(userId);
    const success = await unlock();
    if (success) {
      toast({
        title: "Success",
        description: "User unlocked successfully",
      });
      refetch();
    } else {
      toast({
        title: "Error",
        description: "Failed to unlock user",
        variant: "destructive",
      });
    }
  };

  return (
    <DashboardLayout>
      <PermissionGuard permission="can_manage_users">
        <div className="space-y-6">
          {/* Page header */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
              <p className="text-muted-foreground">
                Kelola profil dan saldo pengguna
              </p>
            </div>
          </div>

          {/* Search */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Daftar Pengguna</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative max-w-sm">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Cari nama, email, atau telepon..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telepon</TableHead>
                      <TableHead className="text-right">Saldo</TableHead>
                      <TableHead>Status</TableHead>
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
                    ) : users.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <p className="text-muted-foreground">Tidak ada data pengguna</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">{user.username}</TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>{user.phone || "-"}</TableCell>
                          <TableCell className="text-right font-semibold text-primary">
                            Rp {Number(user.balance).toLocaleString("id-ID")}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                user.status === "suspended" ? "badge-rejected" : "badge-approved"
                              )}
                            >
                              {user.status === "suspended" ? "Suspended" : "Active"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleViewUser(user)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className={cn(
                                  "h-8 w-8",
                                  user.status === "suspended"
                                    ? "text-success hover:text-success hover:bg-success/10"
                                    : "text-destructive hover:text-destructive hover:bg-destructive/10"
                                )}
                                onClick={() =>
                                  user.status === "suspended"
                                    ? handleUnlock(user.id)
                                    : handleSuspend(user.id)
                                }
                              >
                                {user.status === "suspended" ? (
                                  <Unlock className="h-4 w-4" />
                                ) : (
                                  <Lock className="h-4 w-4" />
                                )}
                              </Button>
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
        </div>
      </PermissionGuard>

      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail User: {selectedUser?.username}</DialogTitle>
            <DialogDescription>
              Informasi lengkap dan riwayat transaksi
            </DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-6">
              {/* Profile Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 rounded-lg border p-4 bg-muted/50">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedUser.email}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Telepon</p>
                  <p className="font-medium">{selectedUser.phone || "-"}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Saldo</p>
                  <p className="font-medium text-primary">
                    Rp {Number(selectedUser.balance).toLocaleString("id-ID")}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <Badge variant={selectedUser.status === "suspended" ? "destructive" : "default"}>
                    {selectedUser.status}
                  </Badge>
                </div>
              </div>

              {/* Transaction History */}
              <div>
                <h3 className="mb-4 text-lg font-semibold">Riwayat Transaksi Terakhir</h3>
                <div className="rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Waktu</TableHead>
                        <TableHead>Tipe</TableHead>
                        <TableHead>Jumlah</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Ket</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {txLoading ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4">Loading...</TableCell>
                        </TableRow>
                      ) : userTransactions.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                            Belum ada transaksi
                          </TableCell>
                        </TableRow>
                      ) : (
                        userTransactions.map((tx) => (
                          <TableRow key={tx.id}>
                            <TableCell className="text-sm">
                              {new Date(tx.created_at).toLocaleDateString("id-ID")} {new Date(tx.created_at).toLocaleTimeString("id-ID")}
                            </TableCell>
                            <TableCell className="capitalize">
                              <span className={tx.type === 'deposit' ? 'text-primary' : 'text-accent'}>
                                {tx.type}
                              </span>
                            </TableCell>
                            <TableCell>
                              Rp {tx.amount.toLocaleString("id-ID")}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn(
                                "capitalize",
                                tx.status === "approved" && "border-green-500 text-green-500",
                                tx.status === "rejected" && "border-red-500 text-red-500",
                                tx.status === "pending" && "border-yellow-500 text-yellow-500",
                              )}>
                                {tx.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                              {tx.rejection_reason || "-"}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
