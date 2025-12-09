import { useState, useEffect } from "react";
import { Clock, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MarketTimerProps {
  endTime: Date | null;
  isOpen: boolean;
}

export function MarketTimer({ endTime, isOpen }: MarketTimerProps) {
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isUrgent, setIsUrgent] = useState(false);

  useEffect(() => {
    if (!endTime || !isOpen) {
      setTimeLeft("");
      return;
    }

    const updateTimer = () => {
      const now = new Date();
      const diff = endTime.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeLeft("00:00:00");
        setIsUrgent(true);
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft(
        `${hours.toString().padStart(2, "0")}:${minutes
          .toString()
          .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
      );

      setIsUrgent(diff < 5 * 60 * 1000);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [endTime, isOpen]);

  return (
    <div className="flex items-center gap-3">
      <Badge
        variant={isOpen ? "default" : "secondary"}
        className={cn(
          "font-medium",
          isOpen ? "bg-gain text-gain-foreground" : "bg-muted text-muted-foreground"
        )}
        data-testid="badge-market-status"
      >
        {isOpen ? "MARKET OPEN" : "MARKET CLOSED"}
      </Badge>

      {isOpen && endTime && timeLeft && (
        <div
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-md font-mono text-sm",
            isUrgent
              ? "bg-loss-muted text-loss"
              : "bg-muted text-muted-foreground"
          )}
          data-testid="text-market-timer"
        >
          {isUrgent ? (
            <AlertTriangle className="h-4 w-4" />
          ) : (
            <Clock className="h-4 w-4" />
          )}
          <span>Closes in: {timeLeft}</span>
        </div>
      )}
    </div>
  );
}
