import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  TrendingUp,
  Settings,
  Newspaper,
  Trophy,
  DollarSign,
  LogOut,
  Lock,
  Unlock,
  Play,
  Pause,
  Loader2,
  Clock,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "@/components/theme-toggle";
import { MarketTimer } from "@/components/market-timer";
import { RankingsTable } from "@/components/rankings-table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import type { Stock, UserRanking, MarketConfig } from "@shared/schema";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});
  const [newsForm, setNewsForm] = useState({
    title: "",
    content: "",
    affectedStockId: "",
    impact: "neutral",
    severity: "medium",
  });
  const [timerMinutes, setTimerMinutes] = useState("");

  const { data: stocks, isLoading: stocksLoading } = useQuery<Stock[]>({
    queryKey: ["/api/stocks"],
  });

  const { data: rankings, isLoading: rankingsLoading } = useQuery<UserRanking[]>({
    queryKey: ["/api/admin/rankings"],
  });

  const { data: marketConfig, isLoading: marketConfigLoading } = useQuery<MarketConfig>({
    queryKey: ["/api/market/config"],
  });

  const [marketOpen, setMarketOpen] = useState(true);
  const [marketEndTime, setMarketEndTime] = useState<Date | null>(null);

  useEffect(() => {
    if (marketConfig) {
      setMarketOpen(marketConfig.isOpen);
      setMarketEndTime(marketConfig.marketEndTime ? new Date(marketConfig.marketEndTime) : null);
    }
  }, [marketConfig]);

  const updatePriceMutation = useMutation({
    mutationFn: async ({ stockId, price }: { stockId: string; price: number }) => {
      return apiRequest("PUT", `/api/admin/stock/${stockId}/price`, { price });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
      toast({ title: "Price updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update price", description: error.message, variant: "destructive" });
    },
  });

  const adjustPriceMutation = useMutation({
    mutationFn: async ({ stockId, percent }: { stockId: string; percent: number }) => {
      const stock = stocks?.find((s) => s.id === stockId);
      if (!stock) throw new Error("Stock not found");
      const newPrice = stock.currentPrice * (1 + percent / 100);
      return apiRequest("PUT", `/api/admin/stock/${stockId}/price`, { price: newPrice });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
      toast({ title: "Price adjusted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to adjust price", description: error.message, variant: "destructive" });
    },
  });

  const freezeStockMutation = useMutation({
    mutationFn: async ({ stockId, frozen }: { stockId: string; frozen: boolean }) => {
      return apiRequest("PUT", `/api/admin/stock/${stockId}/freeze`, { frozen });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
      toast({ title: "Stock freeze status updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update freeze status", description: error.message, variant: "destructive" });
    },
  });

  const publishNewsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/news", {
        title: newsForm.title,
        content: newsForm.content,
        affectedStockId: newsForm.affectedStockId || null,
        impact: newsForm.impact,
        severity: newsForm.severity,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
      setNewsForm({
        title: "",
        content: "",
        affectedStockId: "",
        impact: "neutral",
        severity: "medium",
      });
      toast({ title: "News published successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to publish news", description: error.message, variant: "destructive" });
    },
  });

  const marketStatusMutation = useMutation({
    mutationFn: async (isOpen: boolean) => {
      return apiRequest("PUT", "/api/admin/market/status", { isOpen });
    },
    onSuccess: (_, isOpen) => {
      setMarketOpen(isOpen);
      queryClient.invalidateQueries({ queryKey: ["/api/market/config"] });
      toast({ title: `Market ${isOpen ? "opened" : "closed"}` });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update market status", description: error.message, variant: "destructive" });
    },
  });

  const setTimerMutation = useMutation({
    mutationFn: async (minutes: number) => {
      const endTime = new Date(Date.now() + minutes * 60 * 1000);
      return apiRequest("PUT", "/api/admin/market/timer", { endTime: endTime.toISOString() });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market/config"] });
      setTimerMinutes("");
      toast({ title: "Market timer set successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to set timer", description: error.message, variant: "destructive" });
    },
  });

  const triggerEventMutation = useMutation({
    mutationFn: async (eventType: string) => {
      return apiRequest("POST", "/api/admin/trigger-event", { eventType });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      toast({ title: "Market event triggered!" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to trigger event", description: error.message, variant: "destructive" });
    },
  });

  const handleLogout = async () => {
    await logout();
    setLocation("/login");
  };

  const handlePriceUpdate = (stockId: string) => {
    const price = parseFloat(priceInputs[stockId]);
    if (price > 0) {
      updatePriceMutation.mutate({ stockId, price });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background border-b">
        <div className="flex items-center justify-between p-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-semibold">MockTrade Admin</h1>
              <p className="text-xs text-muted-foreground">Control Panel</p>
            </div>
          </div>

          <MarketTimer endTime={marketEndTime} isOpen={marketOpen} />

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              data-testid="button-admin-logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4">
        <Tabs defaultValue="prices" className="space-y-6">
          <TabsList className="grid w-full max-w-lg grid-cols-4 mx-auto">
            <TabsTrigger value="prices" className="gap-2" data-testid="admin-tab-prices">
              <DollarSign className="h-4 w-4" />
              <span className="hidden sm:inline">Prices</span>
            </TabsTrigger>
            <TabsTrigger value="news" className="gap-2" data-testid="admin-tab-news">
              <Newspaper className="h-4 w-4" />
              <span className="hidden sm:inline">News</span>
            </TabsTrigger>
            <TabsTrigger value="market" className="gap-2" data-testid="admin-tab-market">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Market</span>
            </TabsTrigger>
            <TabsTrigger value="rankings" className="gap-2" data-testid="admin-tab-rankings">
              <Trophy className="h-4 w-4" />
              <span className="hidden sm:inline">Rankings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="prices" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Price Control</CardTitle>
                <CardDescription>
                  Manually update stock prices or apply percentage changes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stocks?.map((stock) => (
                    <div
                      key={stock.id}
                      className="flex flex-wrap items-center gap-4 p-4 rounded-md bg-muted"
                      data-testid={`admin-stock-row-${stock.symbol}`}
                    >
                      <div className="flex-1 min-w-[150px]">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono">
                            {stock.symbol}
                          </Badge>
                          {stock.isFrozen && (
                            <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{stock.name}</p>
                      </div>

                      <div className="text-right min-w-[100px]">
                        <p className="font-mono font-semibold tabular-nums">
                          ₹{stock.currentPrice.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => adjustPriceMutation.mutate({ stockId: stock.id, percent: -10 })}
                          disabled={adjustPriceMutation.isPending}
                          className="bg-loss-muted text-loss"
                        >
                          -10%
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => adjustPriceMutation.mutate({ stockId: stock.id, percent: -5 })}
                          disabled={adjustPriceMutation.isPending}
                          className="bg-loss-muted text-loss"
                        >
                          -5%
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => adjustPriceMutation.mutate({ stockId: stock.id, percent: 5 })}
                          disabled={adjustPriceMutation.isPending}
                          className="bg-gain-muted text-gain"
                        >
                          +5%
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => adjustPriceMutation.mutate({ stockId: stock.id, percent: 10 })}
                          disabled={adjustPriceMutation.isPending}
                          className="bg-gain-muted text-gain"
                        >
                          +10%
                        </Button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="0.01"
                          step="0.01"
                          placeholder="New price"
                          value={priceInputs[stock.id] || ""}
                          onChange={(e) =>
                            setPriceInputs((prev) => ({
                              ...prev,
                              [stock.id]: e.target.value,
                            }))
                          }
                          className="w-28"
                          data-testid={`input-price-${stock.symbol}`}
                        />
                        <Button
                          size="sm"
                          onClick={() => handlePriceUpdate(stock.id)}
                          disabled={updatePriceMutation.isPending}
                          data-testid={`button-update-price-${stock.symbol}`}
                        >
                          Update
                        </Button>
                      </div>

                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          freezeStockMutation.mutate({
                            stockId: stock.id,
                            frozen: !stock.isFrozen,
                          })
                        }
                        disabled={freezeStockMutation.isPending}
                        data-testid={`button-freeze-${stock.symbol}`}
                      >
                        {stock.isFrozen ? (
                          <Unlock className="h-4 w-4" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="news" className="space-y-4">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Publish News</CardTitle>
                  <CardDescription>
                    Post news that can affect stock prices
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="news-title">Title</Label>
                    <Input
                      id="news-title"
                      placeholder="Breaking news headline..."
                      value={newsForm.title}
                      onChange={(e) =>
                        setNewsForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      data-testid="input-news-title"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="news-content">Content</Label>
                    <Textarea
                      id="news-content"
                      placeholder="Full news content..."
                      value={newsForm.content}
                      onChange={(e) =>
                        setNewsForm((prev) => ({ ...prev, content: e.target.value }))
                      }
                      rows={4}
                      data-testid="input-news-content"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Affected Stock (Optional)</Label>
                    <Select
                      value={newsForm.affectedStockId}
                      onValueChange={(value) =>
                        setNewsForm((prev) => ({ ...prev, affectedStockId: value }))
                      }
                    >
                      <SelectTrigger data-testid="select-affected-stock">
                        <SelectValue placeholder="Select a stock" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        {stocks?.map((stock) => (
                          <SelectItem key={stock.id} value={stock.id}>
                            {stock.symbol} - {stock.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Impact</Label>
                      <Select
                        value={newsForm.impact}
                        onValueChange={(value) =>
                          setNewsForm((prev) => ({ ...prev, impact: value }))
                        }
                      >
                        <SelectTrigger data-testid="select-news-impact">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="positive">Positive</SelectItem>
                          <SelectItem value="neutral">Neutral</SelectItem>
                          <SelectItem value="negative">Negative</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Severity</Label>
                      <Select
                        value={newsForm.severity}
                        onValueChange={(value) =>
                          setNewsForm((prev) => ({ ...prev, severity: value }))
                        }
                      >
                        <SelectTrigger data-testid="select-news-severity">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    onClick={() => publishNewsMutation.mutate()}
                    disabled={
                      publishNewsMutation.isPending ||
                      !newsForm.title ||
                      !newsForm.content
                    }
                    data-testid="button-publish-news"
                  >
                    {publishNewsMutation.isPending && (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    )}
                    Publish News
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Market Events</CardTitle>
                  <CardDescription>
                    Trigger preset events that affect multiple stocks
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={() => triggerEventMutation.mutate("rbi_rate_cut")}
                    disabled={triggerEventMutation.isPending}
                    data-testid="button-event-rbi"
                  >
                    <Zap className="h-4 w-4 text-gain" />
                    RBI Rate Cut (+3-5% Banking)
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={() => triggerEventMutation.mutate("geopolitical_tension")}
                    disabled={triggerEventMutation.isPending}
                    data-testid="button-event-geopolitical"
                  >
                    <Zap className="h-4 w-4 text-loss" />
                    Geopolitical Tension (-2-4% All)
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={() => triggerEventMutation.mutate("tech_boom")}
                    disabled={triggerEventMutation.isPending}
                    data-testid="button-event-tech"
                  >
                    <Zap className="h-4 w-4 text-gain" />
                    Tech Boom (+4-8% Tech stocks)
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={() => triggerEventMutation.mutate("market_crash")}
                    disabled={triggerEventMutation.isPending}
                    data-testid="button-event-crash"
                  >
                    <Zap className="h-4 w-4 text-loss" />
                    Market Crash (-5-10% All)
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="market" className="space-y-4">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Market Status</CardTitle>
                  <CardDescription>
                    Control market open/close state
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between p-4 rounded-md bg-muted">
                    <div className="flex items-center gap-3">
                      {marketOpen ? (
                        <Play className="h-5 w-5 text-gain" />
                      ) : (
                        <Pause className="h-5 w-5 text-loss" />
                      )}
                      <div>
                        <p className="font-medium">
                          Market is {marketOpen ? "Open" : "Closed"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {marketOpen
                            ? "Trading is enabled"
                            : "Trading is disabled"}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={marketOpen}
                      onCheckedChange={(checked) =>
                        marketStatusMutation.mutate(checked)
                      }
                      disabled={marketStatusMutation.isPending}
                      data-testid="switch-market-status"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Market Timer</CardTitle>
                  <CardDescription>
                    Set countdown timer for market close
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <Input
                      type="number"
                      min="1"
                      placeholder="Minutes until close"
                      value={timerMinutes}
                      onChange={(e) => setTimerMinutes(e.target.value)}
                      data-testid="input-timer-minutes"
                    />
                    <Button
                      onClick={() => setTimerMutation.mutate(parseInt(timerMinutes))}
                      disabled={
                        setTimerMutation.isPending || !timerMinutes || parseInt(timerMinutes) < 1
                      }
                      data-testid="button-set-timer"
                    >
                      {setTimerMutation.isPending && (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      )}
                      Set Timer
                    </Button>
                  </div>

                  {marketEndTime && (
                    <p className="text-sm text-muted-foreground">
                      Market closes at:{" "}
                      {marketEndTime.toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="rankings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Team Rankings</CardTitle>
                <CardDescription>
                  Leaderboard sorted by total portfolio value
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RankingsTable rankings={rankings} isLoading={rankingsLoading} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
