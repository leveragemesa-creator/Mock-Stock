import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, TrendingUp, TrendingDown, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Stock, HoldingWithStock } from "@shared/schema";
import { cn } from "@/lib/utils";

interface OrderModalProps {
  stock: Stock;
  holding?: HoldingWithStock;
  availableFunds: number;
  isOpen: boolean;
  onClose: () => void;
  marketOpen: boolean;
}

export function OrderModal({
  stock,
  holding,
  availableFunds,
  isOpen,
  onClose,
  marketOpen,
}: OrderModalProps) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [quantity, setQuantity] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  const { toast } = useToast();

  const qty = parseInt(quantity) || 0;
  const price = orderType === "limit" ? parseFloat(limitPrice) || 0 : stock.currentPrice;
  const totalAmount = qty * price;
  const maxBuyQty = Math.floor(availableFunds / stock.currentPrice);
  const maxSellQty = holding?.quantity || 0;

  const orderMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/orders/place", {
        stockId: stock.id,
        type: orderType,
        side,
        quantity: qty,
        price: orderType === "limit" ? price : undefined,
      });
    },
    onSuccess: () => {
      toast({
        title: "Order placed successfully",
        description: `${side === "buy" ? "Bought" : "Sold"} ${qty} shares of ${stock.symbol}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio/holdings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders/my-orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      handleClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Order failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setQuantity("");
    setLimitPrice("");
    setOrderType("market");
    setSide("buy");
    onClose();
  };

  const canSubmit = qty > 0 && 
    (orderType === "market" || price > 0) &&
    (side === "buy" ? totalAmount <= availableFunds : qty <= maxSellQty) &&
    marketOpen &&
    !stock.isFrozen;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Trade {stock.symbol}
            <span className="text-muted-foreground font-normal text-base">
              {stock.name}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {!marketOpen && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>Market is closed. Trading is disabled.</AlertDescription>
            </Alert>
          )}

          {stock.isFrozen && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>This stock is frozen. Trading is disabled.</AlertDescription>
            </Alert>
          )}

          <div className="flex items-center justify-between p-3 rounded-md bg-muted">
            <span className="text-sm text-muted-foreground">Current Price</span>
            <span className="text-lg font-mono font-semibold tabular-nums">
              ₹{stock.currentPrice.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <Tabs value={side} onValueChange={(v) => setSide(v as "buy" | "sell")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger
                value="buy"
                className={cn(
                  "data-[state=active]:bg-gain data-[state=active]:text-gain-foreground"
                )}
                data-testid="tab-buy"
              >
                <TrendingUp className="h-4 w-4 mr-2" />
                Buy
              </TabsTrigger>
              <TabsTrigger
                value="sell"
                className={cn(
                  "data-[state=active]:bg-loss data-[state=active]:text-loss-foreground"
                )}
                data-testid="tab-sell"
              >
                <TrendingDown className="h-4 w-4 mr-2" />
                Sell
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <RadioGroup
            value={orderType}
            onValueChange={(v) => setOrderType(v as "market" | "limit")}
            className="flex gap-4"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="market" id="market" data-testid="radio-market" />
              <Label htmlFor="market">Market Order</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="limit" id="limit" data-testid="radio-limit" />
              <Label htmlFor="limit">Limit Order</Label>
            </div>
          </RadioGroup>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="quantity">Quantity</Label>
                <span className="text-xs text-muted-foreground">
                  Max: {side === "buy" ? maxBuyQty : maxSellQty}
                </span>
              </div>
              <Input
                id="quantity"
                type="number"
                min="1"
                max={side === "buy" ? maxBuyQty : maxSellQty}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Enter quantity"
                data-testid="input-quantity"
              />
            </div>

            {orderType === "limit" && (
              <div className="space-y-2">
                <Label htmlFor="limit-price">Limit Price (₹)</Label>
                <Input
                  id="limit-price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  placeholder="Enter limit price"
                  data-testid="input-limit-price"
                />
              </div>
            )}
          </div>

          <div className="space-y-2 p-3 rounded-md bg-muted">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {side === "buy" ? "Available Funds" : "Holdings"}
              </span>
              <span className="font-mono tabular-nums">
                {side === "buy"
                  ? `₹${availableFunds.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                  : `${maxSellQty} shares`}
              </span>
            </div>
            <div className="flex items-center justify-between font-medium">
              <span>{side === "buy" ? "Total Cost" : "Total Proceeds"}</span>
              <span className="font-mono text-lg tabular-nums" data-testid="text-total-amount">
                ₹{totalAmount.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={handleClose} data-testid="button-cancel-order">
            Cancel
          </Button>
          <Button
            onClick={() => orderMutation.mutate()}
            disabled={!canSubmit || orderMutation.isPending}
            className={cn(
              side === "buy"
                ? "bg-gain hover:bg-gain/90"
                : "bg-loss hover:bg-loss/90"
            )}
            data-testid="button-place-order"
          >
            {orderMutation.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            {side === "buy" ? "Buy" : "Sell"} {qty > 0 ? qty : ""} Shares
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
