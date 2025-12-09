import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { HoldingWithStock } from "@shared/schema";

interface HoldingsTableProps {
  holdings: HoldingWithStock[] | undefined;
  isLoading: boolean;
  onStockClick?: (stockId: string) => void;
}

export function HoldingsTable({ holdings, isLoading, onStockClick }: HoldingsTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!holdings || holdings.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No holdings yet. Start trading to build your portfolio!</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead>Stock</TableHead>
            <TableHead className="text-right">Qty</TableHead>
            <TableHead className="text-right">Avg Price</TableHead>
            <TableHead className="text-right">Current Price</TableHead>
            <TableHead className="text-right">Current Value</TableHead>
            <TableHead className="text-right">P&L</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {holdings.map((holding) => {
            const pnlPercent =
              ((holding.stock.currentPrice - holding.avgBuyPrice) / holding.avgBuyPrice) * 100;
            const isPositive = holding.unrealizedPnl > 0;
            const isNegative = holding.unrealizedPnl < 0;

            return (
              <TableRow
                key={holding.id}
                className="cursor-pointer hover-elevate"
                onClick={() => onStockClick?.(holding.stockId)}
                data-testid={`row-holding-${holding.stock.symbol}`}
              >
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono">
                      {holding.stock.symbol}
                    </Badge>
                    <span className="text-sm text-muted-foreground hidden sm:inline">
                      {holding.stock.name}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {holding.quantity}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  ₹{holding.avgBuyPrice.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  ₹{holding.stock.currentPrice.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  ₹{holding.currentValue.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell className="text-right">
                  <div
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded text-sm font-medium font-mono tabular-nums",
                      isPositive && "bg-gain-muted text-gain",
                      isNegative && "bg-loss-muted text-loss",
                      !isPositive && !isNegative && "bg-muted text-muted-foreground"
                    )}
                  >
                    {isPositive && <TrendingUp className="h-3 w-3" />}
                    {isNegative && <TrendingDown className="h-3 w-3" />}
                    {!isPositive && !isNegative && <Minus className="h-3 w-3" />}
                    <span>
                      {isPositive && "+"}
                      ₹{holding.unrealizedPnl.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                    <span className="text-xs opacity-75">({pnlPercent.toFixed(2)}%)</span>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
