import { io, Socket } from "socket.io-client";
import type { Stock, News } from "@shared/schema";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io({
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export type PriceUpdateHandler = (stock: Stock) => void;
export type NewsAlertHandler = (news: News) => void;
export type MarketStatusHandler = (status: { isOpen: boolean; endTime?: string }) => void;

export function onPriceUpdate(handler: PriceUpdateHandler) {
  const s = getSocket();
  s.on("price-update", handler);
  return () => s.off("price-update", handler);
}

export function onNewsAlert(handler: NewsAlertHandler) {
  const s = getSocket();
  s.on("news-alert", handler);
  return () => s.off("news-alert", handler);
}

export function onMarketStatus(handler: MarketStatusHandler) {
  const s = getSocket();
  s.on("market-status", handler);
  return () => s.off("market-status", handler);
}
