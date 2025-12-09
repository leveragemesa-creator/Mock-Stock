import { Trophy, TrendingUp, TrendingDown, Minus, Medal } from "lucide-react";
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
import type { UserRanking } from "@shared/schema";

interface RankingsTableProps {
  rankings: UserRanking[] | undefined;
  isLoading: boolean;
  currentUserId?: string;
}

export function RankingsTable({ rankings, isLoading, currentUserId }: RankingsTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!rankings || rankings.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No rankings available yet.</p>
      </div>
    );
  }

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-yellow-500/20 text-yellow-600">
          <Trophy className="h-4 w-4" />
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-400/20 text-gray-500">
          <Medal className="h-4 w-4" />
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-amber-600/20 text-amber-700">
          <Medal className="h-4 w-4" />
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-muted-foreground font-medium">
        {rank}
      </div>
    );
  };

  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-16">Rank</TableHead>
            <TableHead>Team</TableHead>
            <TableHead className="text-right">Portfolio Value</TableHead>
            <TableHead className="text-right">P&L</TableHead>
            <TableHead className="text-right">Return</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rankings.map((team) => {
            const isCurrentUser = team.userId === currentUserId;
            const isPositive = team.totalPnl > 0;
            const isNegative = team.totalPnl < 0;

            return (
              <TableRow
                key={team.userId}
                className={cn(isCurrentUser && "bg-primary/5")}
                data-testid={`row-ranking-${team.rank}`}
              >
                <TableCell>{getRankBadge(team.rank)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{team.teamName}</span>
                    {isCurrentUser && (
                      <Badge variant="secondary" className="text-xs">
                        You
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums font-medium">
                  ₹{team.portfolioValue.toLocaleString("en-IN", {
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
                      ₹{team.totalPnl.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <span
                    className={cn(
                      "font-mono tabular-nums",
                      isPositive && "text-gain",
                      isNegative && "text-loss",
                      !isPositive && !isNegative && "text-muted-foreground"
                    )}
                  >
                    {isPositive && "+"}
                    {team.pnlPercent.toFixed(2)}%
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
