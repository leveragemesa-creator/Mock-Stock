import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TrendingUp, BarChart3, Newspaper, Wallet, LogOut, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "@/components/theme-toggle";
import { MarketTimer } from "@/components/market-timer";
import { StockCard } from "@/components/stock-card";
import { NewsCard } from "@/components/news-card";
import { OrderModal } from "@/components/order-modal";
import { PortfolioStatsCards } from "@/components/portfolio-stats";
import { HoldingsTable } from "@/components/holdings-table";
import { TransactionsTable } from "@/components/transactions-table";
import { RankingsTable } from "@/components/rankings-table";
import { onPriceUpdate, onNewsAlert, onMarketStatus } from "@/lib/socket";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type {
  StockWithChange,
  Stock,
  NewsWithStock,
  HoldingWithStock,
  TransactionWithStock,
  PortfolioStats,
  UserRanking,
  MarketConfig,
} from "@shared/schema";

export default function UserDashboard() {
  const { user, logout, refreshUser } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [marketConfig, setMarketConfig] = useState<{ isOpen: boolean; endTime: Date | null }>({
    isOpen: true,
    endTime: null,
  });

  const { data: stocks, isLoading: stocksLoading } = useQuery<StockWithChange[]>({
    queryKey: ["/api/stocks"],
  });

  const { data: news, isLoading: newsLoading } = useQuery<NewsWithStock[]>({
    queryKey: ["/api/news"],
  });

  const { data: holdings, isLoading: holdingsLoading } = useQuery<HoldingWithStock[]>({
    queryKey: ["/api/portfolio/holdings"],
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery<TransactionWithStock[]>({
    queryKey: ["/api/portfolio/transactions"],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<PortfolioStats>({
    queryKey: ["/api/portfolio/stats"],
  });

  const { data: rankings, isLoading: rankingsLoading } = useQuery<UserRanking[]>({
    queryKey: ["/api/admin/rankings"],
  });

  const { data: marketConfigData } = useQuery<MarketConfig>({
    queryKey: ["/api/market/config"],
  });

  useEffect(() => {
    if (marketConfigData) {
      setMarketConfig({
        isOpen: marketConfigData.isOpen,
        endTime: marketConfigData.marketEndTime ? new Date(marketConfigData.marketEndTime) : null,
      });
    }
  }, [marketConfigData]);

  useEffect(() => {
    const unsubPrice = onPriceUpdate(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio/holdings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio/stats"] });
    });

    const unsubNews = onNewsAlert((newsItem) => {
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
      toast({
        title: "News Alert",
        description: newsItem.title,
      });
    });

    const unsubMarket = onMarketStatus((status) => {
      setMarketConfig({
        isOpen: status.isOpen,
        endTime: status.endTime ? new Date(status.endTime) : null,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/market/config"] });
    });

    return () => {
      unsubPrice();
      unsubNews();
      unsubMarket();
    };
  }, [toast]);

  const handleLogout = async () => {
    await logout();
    setLocation("/login");
  };

  const handleStockClick = (stock: StockWithChange) => {
    setSelectedStock(stock);
    setIsOrderModalOpen(true);
  };

  const filteredStocks = stocks?.filter(
    (stock) =>
      stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stock.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedHolding = holdings?.find((h) => h.stockId === selectedStock?.id);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background border-b">
        <div className="flex items-center justify-between p-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div className="hidden sm:block">
              <h1 className="font-semibold">MockTrade</h1>
              <p className="text-xs text-muted-foreground">{user?.teamName}</p>
            </div>
          </div>

          <MarketTimer endTime={marketConfig.endTime} isOpen={marketConfig.isOpen} />

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted text-sm">
              <Wallet className="h-4 w-4 text-muted-foreground" />
              <span className="font-mono tabular-nums font-medium" data-testid="text-user-funds">
                ₹{(user?.currentFunds || 0).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4">
        <Tabs defaultValue="stocks" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-3 mx-auto">
            <TabsTrigger value="stocks" className="gap-2" data-testid="tab-stocks">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Stocks</span>
            </TabsTrigger>
            <TabsTrigger value="news" className="gap-2" data-testid="tab-news">
              <Newspaper className="h-4 w-4" />
              <span className="hidden sm:inline">News</span>
            </TabsTrigger>
            <TabsTrigger value="portfolio" className="gap-2" data-testid="tab-portfolio">
              <Wallet className="h-4 w-4" />
              <span className="hidden sm:inline">Portfolio</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="stocks" className="space-y-6">
            <div className="relative max-w-md mx-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search stocks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-stock-search"
              />
            </div>

            {stocksLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Card key={i}>
                    <CardContent className="p-4">
                      <Skeleton className="h-5 w-20 mb-2" />
                      <Skeleton className="h-4 w-32 mb-4" />
                      <Skeleton className="h-8 w-24" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredStocks?.map((stock) => (
                  <StockCard
                    key={stock.id}
                    stock={stock}
                    onClick={() => handleStockClick(stock)}
                  />
                ))}
              </div>
            )}

            {filteredStocks?.length === 0 && !stocksLoading && (
              <div className="text-center py-12 text-muted-foreground">
                <p>No stocks found matching "{searchQuery}"</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="news" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Market News</CardTitle>
                <CardDescription>
                  Latest news affecting stock prices
                </CardDescription>
              </CardHeader>
              <CardContent>
                {newsLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-24 w-full" />
                    ))}
                  </div>
                ) : news && news.length > 0 ? (
                  <ScrollArea className="h-[600px] pr-4">
                    <div className="space-y-4">
                      {news.map((item) => (
                        <NewsCard
                          key={item.id}
                          news={item}
                          onStockClick={(stockId) => {
                            const stock = stocks?.find((s) => s.id === stockId);
                            if (stock) handleStockClick(stock);
                          }}
                        />
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Newspaper className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No news available yet.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="portfolio" className="space-y-6">
            <PortfolioStatsCards stats={stats} isLoading={statsLoading} />

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Holdings</CardTitle>
                  <CardDescription>Your current stock positions</CardDescription>
                </CardHeader>
                <CardContent>
                  <HoldingsTable
                    holdings={holdings}
                    isLoading={holdingsLoading}
                    onStockClick={(stockId) => {
                      const stock = stocks?.find((s) => s.id === stockId);
                      if (stock) handleStockClick(stock);
                    }}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Transaction History</CardTitle>
                  <CardDescription>Recent trades</CardDescription>
                </CardHeader>
                <CardContent>
                  <TransactionsTable
                    transactions={transactions?.slice(0, 10)}
                    isLoading={transactionsLoading}
                  />
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Leaderboard</CardTitle>
                <CardDescription>Team rankings by portfolio value</CardDescription>
              </CardHeader>
              <CardContent>
                <RankingsTable
                  rankings={rankings}
                  isLoading={rankingsLoading}
                  currentUserId={user?.id}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {selectedStock && (
        <OrderModal
          stock={selectedStock}
          holding={selectedHolding}
          availableFunds={user?.currentFunds || 0}
          isOpen={isOrderModalOpen}
          onClose={() => {
            setIsOrderModalOpen(false);
            setSelectedStock(null);
            refreshUser();
          }}
          marketOpen={marketConfig.isOpen}
        />
      )}
    </div>
  );
}
