import { TrendingUp, TrendingDown, Minus, Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { StockWithChange } from "@shared/schema";

interface StockCardProps {
  stock: StockWithChange;
  onClick?: () => void;
}

export function StockCard({ stock, onClick }: StockCardProps) {
  const isPositive = stock.priceChangePercent > 0;
  const isNegative = stock.priceChangePercent < 0;
  const isNeutral = stock.priceChangePercent === 0;

  return (
    <Card
      className={cn(
        "cursor-pointer transition-all duration-200 hover-elevate",
        stock.isFrozen && "opacity-60"
      )}
      onClick={onClick}
      data-testid={`card-stock-${stock.symbol}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-foreground truncate">
                {stock.symbol}
              </h3>
              {stock.isFrozen && (
                <Lock className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              )}
            </div>
            <p className="text-sm text-muted-foreground truncate">{stock.name}</p>
          </div>
          <Badge
            variant="secondary"
            className={cn(
              "text-xs flex-shrink-0",
              stock.volatilityRating === "High" && "bg-loss-muted text-loss",
              stock.volatilityRating === "Medium" && "bg-warning-muted text-warning",
              stock.volatilityRating === "Low" && "bg-gain-muted text-gain"
            )}
          >
            {stock.volatilityRating}
          </Badge>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-2xl font-semibold font-mono tabular-nums" data-testid={`text-price-${stock.symbol}`}>
              ₹{stock.currentPrice.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
          </div>

          <div
            className={cn(
              "flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium",
              isPositive && "bg-gain-muted text-gain",
              isNegative && "bg-loss-muted text-loss",
              isNeutral && "bg-muted text-muted-foreground"
            )}
            data-testid={`text-change-${stock.symbol}`}
          >
            {isPositive && <TrendingUp className="h-3.5 w-3.5" />}
            {isNegative && <TrendingDown className="h-3.5 w-3.5" />}
            {isNeutral && <Minus className="h-3.5 w-3.5" />}
            <span className="font-mono tabular-nums">
              {isPositive ? "+" : ""}
              {stock.priceChangePercent.toFixed(2)}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
