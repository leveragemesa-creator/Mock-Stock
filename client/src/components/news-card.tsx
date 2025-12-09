import { TrendingUp, TrendingDown, Minus, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { NewsWithStock } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

interface NewsCardProps {
  news: NewsWithStock;
  onStockClick?: (stockId: string) => void;
}

export function NewsCard({ news, onStockClick }: NewsCardProps) {
  const impactIcon = {
    positive: <TrendingUp className="h-3.5 w-3.5" />,
    negative: <TrendingDown className="h-3.5 w-3.5" />,
    neutral: <Minus className="h-3.5 w-3.5" />,
  }[news.impact];

  const impactClass = {
    positive: "bg-gain-muted text-gain",
    negative: "bg-loss-muted text-loss",
    neutral: "bg-muted text-muted-foreground",
  }[news.impact];

  const timeAgo = news.createdAt
    ? formatDistanceToNow(new Date(news.createdAt), { addSuffix: true })
    : "";

  return (
    <Card className="relative" data-testid={`card-news-${news.id}`}>
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-md bg-border" />
      <CardContent className="p-4 pl-5">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="font-medium text-foreground flex-1">{news.title}</h3>
          <Badge className={cn("flex items-center gap-1 flex-shrink-0", impactClass)}>
            {impactIcon}
            <span className="capitalize">{news.impact}</span>
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {news.content}
        </p>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {news.stock && (
              <Badge
                variant="outline"
                className="cursor-pointer hover-elevate"
                onClick={(e) => {
                  e.stopPropagation();
                  onStockClick?.(news.stock!.id);
                }}
                data-testid={`badge-affected-stock-${news.stock.symbol}`}
              >
                {news.stock.symbol}
              </Badge>
            )}
            <Badge variant="secondary" className="text-xs capitalize">
              {news.severity} impact
            </Badge>
          </div>

          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>{timeAgo}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
