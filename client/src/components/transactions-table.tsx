import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight } from "lucide-react";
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
import type { TransactionWithStock } from "@shared/schema";
import { format } from "date-fns";

interface TransactionsTableProps {
  transactions: TransactionWithStock[] | undefined;
  isLoading: boolean;
}

export function TransactionsTable({ transactions, isLoading }: TransactionsTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!transactions || transactions.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No transactions yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead>Time</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Stock</TableHead>
            <TableHead className="text-right">Qty</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">P&L</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((tx) => {
            const isBuy = tx.type === "buy";
            const hasPnl = tx.pnl !== null && tx.pnl !== undefined;
            const isPnlPositive = hasPnl && tx.pnl! > 0;
            const isPnlNegative = hasPnl && tx.pnl! < 0;

            return (
              <TableRow key={tx.id} data-testid={`row-transaction-${tx.id}`}>
                <TableCell className="text-sm text-muted-foreground">
                  {tx.createdAt
                    ? format(new Date(tx.createdAt), "MMM d, HH:mm")
                    : "-"}
                </TableCell>
                <TableCell>
                  <Badge
                    className={cn(
                      "flex items-center gap-1 w-fit",
                      isBuy
                        ? "bg-gain-muted text-gain"
                        : "bg-loss-muted text-loss"
                    )}
                  >
                    {isBuy ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    {isBuy ? "BUY" : "SELL"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-mono">
                    {tx.stock.symbol}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {tx.quantity}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  ₹{tx.price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  ₹{tx.totalAmount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell className="text-right">
                  {hasPnl ? (
                    <div
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded text-sm font-medium font-mono tabular-nums",
                        isPnlPositive && "bg-gain-muted text-gain",
                        isPnlNegative && "bg-loss-muted text-loss",
                        !isPnlPositive && !isPnlNegative && "bg-muted text-muted-foreground"
                      )}
                    >
                      {isPnlPositive && <TrendingUp className="h-3 w-3" />}
                      {isPnlNegative && <TrendingDown className="h-3 w-3" />}
                      <span>
                        {isPnlPositive && "+"}
                        ₹{tx.pnl!.toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
