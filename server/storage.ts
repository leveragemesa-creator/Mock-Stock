import { randomUUID } from "crypto";
import bcrypt from "bcrypt";
import type {
  User, InsertUser,
  Stock, InsertStock,
  Order, InsertOrder,
  Holding, InsertHolding,
  Transaction, InsertTransaction,
  News, InsertNews,
  MarketConfig, InsertMarketConfig,
  StockWithChange,
  HoldingWithStock,
  TransactionWithStock,
  NewsWithStock,
  UserRanking,
  PortfolioStats,
} from "@shared/schema";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser & { password: string }): Promise<User>;
  updateUserFunds(userId: string, funds: number): Promise<void>;
  getAllUsers(): Promise<User[]>;

  // Stocks
  getAllStocks(): Promise<Stock[]>;
  getStock(id: string): Promise<Stock | undefined>;
  getStockBySymbol(symbol: string): Promise<Stock | undefined>;
  updateStock(id: string, data: Partial<Stock>): Promise<void>;
  getStocksWithChange(): Promise<StockWithChange[]>;

  // Orders
  createOrder(order: InsertOrder): Promise<Order>;
  getOrdersByUser(userId: string): Promise<Order[]>;
  getPendingOrders(): Promise<Order[]>;
  updateOrder(id: string, data: Partial<Order>): Promise<void>;
  getOrder(id: string): Promise<Order | undefined>;

  // Holdings
  getHoldingsByUser(userId: string): Promise<Holding[]>;
  getHolding(userId: string, stockId: string): Promise<Holding | undefined>;
  createHolding(holding: InsertHolding): Promise<Holding>;
  updateHolding(id: string, data: Partial<Holding>): Promise<void>;
  deleteHolding(id: string): Promise<void>;
  getHoldingsWithStock(userId: string): Promise<HoldingWithStock[]>;

  // Transactions
  createTransaction(tx: InsertTransaction): Promise<Transaction>;
  getTransactionsByUser(userId: string): Promise<Transaction[]>;
  getTransactionsWithStock(userId: string): Promise<TransactionWithStock[]>;

  // News
  createNews(news: InsertNews): Promise<News>;
  getAllNews(): Promise<News[]>;
  getNewsWithStock(): Promise<NewsWithStock[]>;

  // Market Config
  getMarketConfig(): Promise<MarketConfig>;
  updateMarketConfig(data: Partial<MarketConfig>): Promise<void>;

  // Rankings
  getRankings(): Promise<UserRanking[]>;

  // Portfolio Stats
  getPortfolioStats(userId: string): Promise<PortfolioStats>;
}

const INITIAL_STOCKS: Omit<Stock, "id" | "lastUpdated">[] = [
  { symbol: "HDFC", name: "HDFC Bank Ltd", description: "India's largest private sector bank by assets", currentPrice: 1650, openingPrice: 1650, highPrice: 1650, lowPrice: 1650, volatilityRating: "Low", isFrozen: false },
  { symbol: "VARUNBEV", name: "Varun Beverages Ltd", description: "Leading beverage company, PepsiCo franchisee", currentPrice: 620, openingPrice: 620, highPrice: 620, lowPrice: 620, volatilityRating: "Medium", isFrozen: false },
  { symbol: "COCHINSHIP", name: "Cochin Shipyard Ltd", description: "Largest shipbuilding and maintenance facility in India", currentPrice: 2150, openingPrice: 2150, highPrice: 2150, lowPrice: 2150, volatilityRating: "High", isFrozen: false },
  { symbol: "HAL", name: "Hindustan Aeronautics Ltd", description: "Defense and aerospace company", currentPrice: 4200, openingPrice: 4200, highPrice: 4200, lowPrice: 4200, volatilityRating: "Medium", isFrozen: false },
  { symbol: "IRFC", name: "Indian Railway Finance Corp", description: "Financial arm of Indian Railways", currentPrice: 145, openingPrice: 145, highPrice: 145, lowPrice: 145, volatilityRating: "Low", isFrozen: false },
  { symbol: "ITC", name: "ITC Limited", description: "Diversified conglomerate - FMCG, hotels, agriculture", currentPrice: 465, openingPrice: 465, highPrice: 465, lowPrice: 465, volatilityRating: "Low", isFrozen: false },
  { symbol: "ETERNAL", name: "Zomato (Eternal)", description: "Food delivery and restaurant discovery platform", currentPrice: 330, openingPrice: 330, highPrice: 330, lowPrice: 330, volatilityRating: "High", isFrozen: false },
  { symbol: "INDIGO", name: "InterGlobe Aviation", description: "India's largest passenger airline", currentPrice: 4350, openingPrice: 4350, highPrice: 4350, lowPrice: 4350, volatilityRating: "Medium", isFrozen: false },
  { symbol: "DMART", name: "Avenue Supermarts Ltd", description: "Retail chain of hypermarkets and supermarkets", currentPrice: 3800, openingPrice: 3800, highPrice: 3800, lowPrice: 3800, volatilityRating: "Low", isFrozen: false },
  { symbol: "GROWW", name: "Groww (Billdesk)", description: "Online investment and trading platform", currentPrice: 950, openingPrice: 950, highPrice: 950, lowPrice: 950, volatilityRating: "High", isFrozen: false },
];

export const DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001";

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private stocks: Map<string, Stock> = new Map();
  private orders: Map<string, Order> = new Map();
  private holdings: Map<string, Holding> = new Map();
  private transactions: Map<string, Transaction> = new Map();
  private news: Map<string, News> = new Map();
  private marketConfig: MarketConfig;

  constructor() {
    // Initialize stocks
    INITIAL_STOCKS.forEach((stock) => {
      const id = randomUUID();
      this.stocks.set(id, { ...stock, id, lastUpdated: new Date() });
    });

    // Initialize market config
    this.marketConfig = {
      id: randomUUID(),
      isOpen: true,
      marketEndTime: null,
      createdAt: new Date(),
    };

    // Create admin user synchronously so it's available immediately
    const hashedPassword = bcrypt.hashSync("admin123", 10);
    const adminId = randomUUID();
    this.users.set(adminId, {
      id: adminId,
      email: "admin@event.com",
      password: hashedPassword,
      teamName: "Admin",
      initialFunds: 1000000,
      currentFunds: 1000000,
      role: "admin",
      createdAt: new Date(),
    });

    // Create default demo user (used when no login is required)
    this.users.set(DEFAULT_USER_ID, {
      id: DEFAULT_USER_ID,
      email: "demo@event.com",
      password: "",
      teamName: "Demo Team",
      initialFunds: 1000000,
      currentFunds: 1000000,
      role: "user",
      createdAt: new Date(),
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.email === email);
  }

  async createUser(user: InsertUser & { password: string }): Promise<User> {
    const id = randomUUID();
    const newUser: User = {
      id,
      email: user.email,
      password: user.password,
      teamName: user.teamName,
      initialFunds: 1000000,
      currentFunds: 1000000,
      role: "user",
      createdAt: new Date(),
    };
    this.users.set(id, newUser);
    return newUser;
  }

  async updateUserFunds(userId: string, funds: number): Promise<void> {
    const user = this.users.get(userId);
    if (user) {
      user.currentFunds = funds;
    }
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values()).filter((u) => u.role !== "admin");
  }

  async getAllStocks(): Promise<Stock[]> {
    return Array.from(this.stocks.values());
  }

  async getStock(id: string): Promise<Stock | undefined> {
    return this.stocks.get(id);
  }

  async getStockBySymbol(symbol: string): Promise<Stock | undefined> {
    return Array.from(this.stocks.values()).find((s) => s.symbol === symbol);
  }

  async updateStock(id: string, data: Partial<Stock>): Promise<void> {
    const stock = this.stocks.get(id);
    if (stock) {
      Object.assign(stock, data, { lastUpdated: new Date() });
      if (data.currentPrice !== undefined) {
        if (data.currentPrice > stock.highPrice) stock.highPrice = data.currentPrice;
        if (data.currentPrice < stock.lowPrice) stock.lowPrice = data.currentPrice;
      }
    }
  }

  async getStocksWithChange(): Promise<StockWithChange[]> {
    return Array.from(this.stocks.values()).map((stock) => ({
      ...stock,
      priceChange: stock.currentPrice - stock.openingPrice,
      priceChangePercent: ((stock.currentPrice - stock.openingPrice) / stock.openingPrice) * 100,
    }));
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const newOrder: Order = {
      id,
      ...order,
      status: "pending",
      filledPrice: null,
      filledAt: null,
      createdAt: new Date(),
    };
    this.orders.set(id, newOrder);
    return newOrder;
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values())
      .filter((o) => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getPendingOrders(): Promise<Order[]> {
    return Array.from(this.orders.values()).filter((o) => o.status === "pending");
  }

  async updateOrder(id: string, data: Partial<Order>): Promise<void> {
    const order = this.orders.get(id);
    if (order) {
      Object.assign(order, data);
    }
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async getHoldingsByUser(userId: string): Promise<Holding[]> {
    return Array.from(this.holdings.values()).filter((h) => h.userId === userId);
  }

  async getHolding(userId: string, stockId: string): Promise<Holding | undefined> {
    return Array.from(this.holdings.values()).find(
      (h) => h.userId === userId && h.stockId === stockId
    );
  }

  async createHolding(holding: InsertHolding): Promise<Holding> {
    const id = randomUUID();
    const newHolding: Holding = { id, ...holding, lastUpdated: new Date() };
    this.holdings.set(id, newHolding);
    return newHolding;
  }

  async updateHolding(id: string, data: Partial<Holding>): Promise<void> {
    const holding = this.holdings.get(id);
    if (holding) {
      Object.assign(holding, data, { lastUpdated: new Date() });
    }
  }

  async deleteHolding(id: string): Promise<void> {
    this.holdings.delete(id);
  }

  async getHoldingsWithStock(userId: string): Promise<HoldingWithStock[]> {
    const holdings = await this.getHoldingsByUser(userId);
    return Promise.all(
      holdings.map(async (h) => {
        const stock = await this.getStock(h.stockId);
        const currentValue = h.quantity * (stock?.currentPrice || 0);
        const unrealizedPnl = (stock?.currentPrice || 0 - h.avgBuyPrice) * h.quantity;
        return {
          ...h,
          stock: stock!,
          currentValue,
          unrealizedPnl: ((stock?.currentPrice || 0) - h.avgBuyPrice) * h.quantity,
        };
      })
    );
  }

  async createTransaction(tx: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const newTx: Transaction = { id, ...tx, createdAt: new Date() };
    this.transactions.set(id, newTx);
    return newTx;
  }

  async getTransactionsByUser(userId: string): Promise<Transaction[]> {
    return Array.from(this.transactions.values())
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getTransactionsWithStock(userId: string): Promise<TransactionWithStock[]> {
    const txs = await this.getTransactionsByUser(userId);
    return Promise.all(
      txs.map(async (t) => {
        const stock = await this.getStock(t.stockId);
        return { ...t, stock: stock! };
      })
    );
  }

  async createNews(news: InsertNews): Promise<News> {
    const id = randomUUID();
    const newNews: News = { id, ...news, createdAt: new Date() };
    this.news.set(id, newNews);
    return newNews;
  }

  async getAllNews(): Promise<News[]> {
    return Array.from(this.news.values()).sort(
      (a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async getNewsWithStock(): Promise<NewsWithStock[]> {
    const allNews = await this.getAllNews();
    return Promise.all(
      allNews.map(async (n) => {
        const stock = n.affectedStockId ? await this.getStock(n.affectedStockId) : undefined;
        return { ...n, stock };
      })
    );
  }

  async getMarketConfig(): Promise<MarketConfig> {
    return this.marketConfig;
  }

  async updateMarketConfig(data: Partial<MarketConfig>): Promise<void> {
    Object.assign(this.marketConfig, data);
  }

  async getRankings(): Promise<UserRanking[]> {
    const users = await this.getAllUsers();
    const rankings: UserRanking[] = [];

    for (const user of users) {
      const holdings = await this.getHoldingsWithStock(user.id);
      const holdingsValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
      const portfolioValue = user.currentFunds + holdingsValue;
      const totalPnl = portfolioValue - user.initialFunds;
      const pnlPercent = (totalPnl / user.initialFunds) * 100;

      rankings.push({
        rank: 0,
        userId: user.id,
        teamName: user.teamName,
        portfolioValue,
        totalPnl,
        pnlPercent,
      });
    }

    rankings.sort((a, b) => b.portfolioValue - a.portfolioValue);
    rankings.forEach((r, i) => (r.rank = i + 1));

    return rankings;
  }

  async getPortfolioStats(userId: string): Promise<PortfolioStats> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");

    const holdings = await this.getHoldingsWithStock(userId);
    const transactions = await this.getTransactionsByUser(userId);

    const totalInvested = holdings.reduce((sum, h) => sum + h.avgBuyPrice * h.quantity, 0);
    const currentPortfolioValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
    const unrealizedPnl = holdings.reduce((sum, h) => sum + h.unrealizedPnl, 0);
    const realizedPnl = transactions
      .filter((t) => t.type === "sell" && t.pnl)
      .reduce((sum, t) => sum + (t.pnl || 0), 0);

    return {
      totalFunds: user.currentFunds,
      totalInvested,
      currentPortfolioValue,
      unrealizedPnl,
      realizedPnl,
      totalPnl: unrealizedPnl + realizedPnl,
    };
  }
}

export const storage = new MemStorage();
