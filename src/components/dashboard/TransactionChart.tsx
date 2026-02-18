import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const data = [
  { name: "Sen", deposit: 45000000, withdraw: 24000000 },
  { name: "Sel", deposit: 52000000, withdraw: 31000000 },
  { name: "Rab", deposit: 48000000, withdraw: 28000000 },
  { name: "Kam", deposit: 61000000, withdraw: 42000000 },
  { name: "Jum", deposit: 55000000, withdraw: 35000000 },
  { name: "Sab", deposit: 67000000, withdraw: 48000000 },
  { name: "Min", deposit: 72000000, withdraw: 51000000 },
];

export function TransactionChart() {
  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(0)}jt`;
    }
    return `${(value / 1000).toFixed(0)}rb`;
  };

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">
          Transaction Overview
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorDeposit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(158 64% 40%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(158 64% 40%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorWithdraw" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(38 92% 50%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(38 92% 50%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                className="text-xs text-muted-foreground"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={formatCurrency}
                className="text-xs text-muted-foreground"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  borderColor: "hsl(var(--border))",
                  borderRadius: "0.5rem",
                }}
                formatter={(value: number) => [
                  `Rp ${value.toLocaleString("id-ID")}`,
                ]}
              />
              <Area
                type="monotone"
                dataKey="deposit"
                stroke="hsl(158 64% 40%)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorDeposit)"
                name="Deposit"
              />
              <Area
                type="monotone"
                dataKey="withdraw"
                stroke="hsl(38 92% 50%)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorWithdraw)"
                name="Withdraw"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 flex justify-center gap-6">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-primary" />
            <span className="text-sm text-muted-foreground">Deposit</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-accent" />
            <span className="text-sm text-muted-foreground">Withdraw</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
