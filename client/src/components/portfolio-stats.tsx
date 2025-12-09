import { TrendingUp, TrendingDown, Wallet, PiggyBank, BarChart3, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PortfolioStats } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

interface PortfolioStatsProps {
  stats: PortfolioStats | undefined;
  isLoading: boolean;
}

export function PortfolioStatsCards({ stats, isLoading }: PortfolioStatsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-28" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const items = [
    {
      label: "Available Funds",
      value: stats.totalFunds,
      icon: Wallet,
      color: "text-primary",
    },
    {
      label: "Total Invested",
      value: stats.totalInvested,
      icon: PiggyBank,
      color: "text-muted-foreground",
    },
    {
      label: "Portfolio Value",
      value: stats.currentPortfolioValue,
      icon: BarChart3,
      color: "text-foreground",
    },
    {
      label: "Total P&L",
      value: stats.totalPnl,
      icon: stats.totalPnl > 0 ? TrendingUp : stats.totalPnl < 0 ? TrendingDown : Minus,
      color: stats.totalPnl > 0 ? "text-gain" : stats.totalPnl < 0 ? "text-loss" : "text-muted-foreground",
      isProfit: true,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <Card key={index} data-testid={`card-stat-${index}`}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon className={cn("h-4 w-4", item.color)} />
                <span className="text-sm text-muted-foreground">{item.label}</span>
              </div>
              <p
                className={cn(
                  "text-xl font-semibold font-mono tabular-nums",
                  item.color
                )}
              >
                {item.isProfit && item.value > 0 && "+"}
                ₹{item.value.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
