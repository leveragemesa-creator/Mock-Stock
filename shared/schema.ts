import { pgTable, text, varchar, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  teamName: text("team_name").notNull(),
  initialFunds: real("initial_funds").notNull().default(1000000),
  currentFunds: real("current_funds").notNull().default(1000000),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  password: true,
  teamName: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Stocks table
export const stocks = pgTable("stocks", {
  id: varchar("id", { length: 36 }).primaryKey(),
  symbol: text("symbol").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  currentPrice: real("current_price").notNull(),
  openingPrice: real("opening_price").notNull(),
  highPrice: real("high_price").notNull(),
  lowPrice: real("low_price").notNull(),
  volatilityRating: text("volatility_rating").notNull().default("Medium"),
  isFrozen: boolean("is_frozen").notNull().default(false),
  lastUpdated: timestamp("last_updated").defaultNow(),
});

export const insertStockSchema = createInsertSchema(stocks).omit({
  id: true,
  lastUpdated: true,
});

export type InsertStock = z.infer<typeof insertStockSchema>;
export type Stock = typeof stocks.$inferSelect;

// Orders table
export const orders = pgTable("orders", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  stockId: varchar("stock_id", { length: 36 }).notNull(),
  type: text("type").notNull(), // market/limit
  side: text("side").notNull(), // buy/sell
  quantity: integer("quantity").notNull(),
  price: real("price"), // for limit orders
  status: text("status").notNull().default("pending"), // pending/filled/cancelled
  filledPrice: real("filled_price"),
  filledAt: timestamp("filled_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  filledPrice: true,
  filledAt: true,
  createdAt: true,
  status: true,
});

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

// Holdings table
export const holdings = pgTable("holdings", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  stockId: varchar("stock_id", { length: 36 }).notNull(),
  quantity: integer("quantity").notNull(),
  avgBuyPrice: real("avg_buy_price").notNull(),
  lastUpdated: timestamp("last_updated").defaultNow(),
});

export const insertHoldingSchema = createInsertSchema(holdings).omit({
  id: true,
  lastUpdated: true,
});

export type InsertHolding = z.infer<typeof insertHoldingSchema>;
export type Holding = typeof holdings.$inferSelect;

// Transactions table
export const transactions = pgTable("transactions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  stockId: varchar("stock_id", { length: 36 }).notNull(),
  type: text("type").notNull(), // buy/sell
  quantity: integer("quantity").notNull(),
  price: real("price").notNull(),
  totalAmount: real("total_amount").notNull(),
  pnl: real("pnl"), // for sell transactions
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

// News table
export const news = pgTable("news", {
  id: varchar("id", { length: 36 }).primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  affectedStockId: varchar("affected_stock_id", { length: 36 }),
  impact: text("impact").notNull(), // positive/neutral/negative
  severity: text("severity").notNull(), // low/medium/high
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertNewsSchema = createInsertSchema(news).omit({
  id: true,
  createdAt: true,
});

export type InsertNews = z.infer<typeof insertNewsSchema>;
export type News = typeof news.$inferSelect;

// Market config table
export const marketConfig = pgTable("market_config", {
  id: varchar("id", { length: 36 }).primaryKey(),
  isOpen: boolean("is_open").notNull().default(true),
  marketEndTime: timestamp("market_end_time"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMarketConfigSchema = createInsertSchema(marketConfig).omit({
  id: true,
  createdAt: true,
});

export type InsertMarketConfig = z.infer<typeof insertMarketConfigSchema>;
export type MarketConfig = typeof marketConfig.$inferSelect;

// API response types
export type StockWithChange = Stock & {
  priceChange: number;
  priceChangePercent: number;
};

export type HoldingWithStock = Holding & {
  stock: Stock;
  currentValue: number;
  unrealizedPnl: number;
};

export type TransactionWithStock = Transaction & {
  stock: Stock;
};

export type NewsWithStock = News & {
  stock?: Stock;
};

export type UserRanking = {
  rank: number;
  userId: string;
  teamName: string;
  portfolioValue: number;
  totalPnl: number;
  pnlPercent: number;
};

export type PortfolioStats = {
  totalFunds: number;
  totalInvested: number;
  currentPortfolioValue: number;
  unrealizedPnl: number;
  realizedPnl: number;
  totalPnl: number;
};
