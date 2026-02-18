import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon: LucideIcon;
  variant?: "default" | "emerald" | "gold" | "info";
}

export function StatCard({
  title,
  value,
  change,
  changeType = "neutral",
  icon: Icon,
  variant = "default",
}: StatCardProps) {
  return (
    <div
      className={cn(
        "stat-card group",
        variant === "emerald" && "stat-card-emerald",
        variant === "gold" && "stat-card-gold",
        variant === "info" && "border-info/20 bg-gradient-to-br from-info/5 to-info/10"
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold tracking-tight animate-count-up lg:text-3xl">
            {value}
          </p>
          {change && (
            <p
              className={cn(
                "flex items-center text-xs font-medium",
                changeType === "positive" && "text-success",
                changeType === "negative" && "text-destructive",
                changeType === "neutral" && "text-muted-foreground"
              )}
            >
              {change}
            </p>
          )}
        </div>
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-xl transition-transform group-hover:scale-110",
            variant === "emerald" && "bg-primary/10 text-primary",
            variant === "gold" && "bg-accent/10 text-accent",
            variant === "info" && "bg-info/10 text-info",
            variant === "default" && "bg-muted text-muted-foreground"
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}
