import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { Server as SocketIOServer } from "socket.io";
import bcrypt from "bcrypt";
import session from "express-session";
import { storage, DEFAULT_USER_ID } from "./storage";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Session middleware
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "mocktrade-secret-key-change-in-prod",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: false,
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000,
      },
    })
  );

  // Socket.IO setup
  const io = new SocketIOServer(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);
    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  // Auth middleware — falls back to the default demo user when no session exists
  const requireAuth = (req: Request, res: Response, next: Function) => {
    if (!req.session.userId) {
      req.session.userId = DEFAULT_USER_ID;
    }
    next();
  };

  const requireAdmin = async (req: Request, res: Response, next: Function) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  };

  // === AUTH ROUTES ===
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, teamName } = req.body;
      if (!email || !password || !teamName) {
        return res.status(400).json({ message: "All fields are required" });
      }

      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ email, password: hashedPassword, teamName });
      req.session.userId = user.id;

      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      req.session.userId = user.id;
      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    const user = await storage.getUser(req.session.userId!);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    const { password: _, ...safeUser } = user;
    res.json({ user: safeUser });
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  // === STOCK ROUTES ===
  app.get("/api/stocks", requireAuth, async (req, res) => {
    const stocks = await storage.getStocksWithChange();
    res.json(stocks);
  });

  app.get("/api/stocks/:id", requireAuth, async (req, res) => {
    const stock = await storage.getStock(req.params.id);
    if (!stock) {
      return res.status(404).json({ message: "Stock not found" });
    }
    res.json(stock);
  });

  // === ORDER ROUTES ===
  app.post("/api/orders/place", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { stockId, type, side, quantity, price } = req.body;

      // Validate inputs
      if (!stockId || !type || !side || !quantity || quantity <= 0) {
        return res.status(400).json({ message: "Invalid order data" });
      }

      const user = await storage.getUser(userId);
      const stock = await storage.getStock(stockId);
      const config = await storage.getMarketConfig();

      if (!user || !stock) {
        return res.status(404).json({ message: "User or stock not found" });
      }

      if (!config.isOpen) {
        return res.status(400).json({ message: "Market is closed" });
      }

      if (stock.isFrozen) {
        return res.status(400).json({ message: "This stock is frozen" });
      }

      const execPrice = type === "limit" ? price : stock.currentPrice;
      const totalAmount = quantity * execPrice;

      if (side === "buy") {
        if (user.currentFunds < totalAmount) {
          return res.status(400).json({ message: "Insufficient funds" });
        }

        if (type === "market") {
          // Execute immediately
          await storage.updateUserFunds(userId, user.currentFunds - totalAmount);

          // Update or create holding
          const holding = await storage.getHolding(userId, stockId);
          if (holding) {
            const newQty = holding.quantity + quantity;
            const newAvg = (holding.avgBuyPrice * holding.quantity + totalAmount) / newQty;
            await storage.updateHolding(holding.id, { quantity: newQty, avgBuyPrice: newAvg });
          } else {
            await storage.createHolding({
              userId,
              stockId,
              quantity,
              avgBuyPrice: execPrice,
            });
          }

          // Record transaction
          await storage.createTransaction({
            userId,
            stockId,
            type: "buy",
            quantity,
            price: execPrice,
            totalAmount,
            pnl: null,
          });

          // Create filled order
          const order = await storage.createOrder({
            userId,
            stockId,
            type,
            side,
            quantity,
            price: execPrice,
          });
          await storage.updateOrder(order.id, {
            status: "filled",
            filledPrice: execPrice,
            filledAt: new Date(),
          });

          res.json({ message: "Order filled", order });
        } else {
          // Limit order - create pending
          const order = await storage.createOrder({
            userId,
            stockId,
            type,
            side,
            quantity,
            price,
          });
          res.json({ message: "Limit order placed", order });
        }
      } else {
        // Sell
        const holding = await storage.getHolding(userId, stockId);
        if (!holding || holding.quantity < quantity) {
          return res.status(400).json({ message: "Insufficient holdings" });
        }

        if (type === "market") {
          // Calculate P&L
          const pnl = (execPrice - holding.avgBuyPrice) * quantity;

          // Update funds
          await storage.updateUserFunds(userId, user.currentFunds + totalAmount);

          // Update holding
          const newQty = holding.quantity - quantity;
          if (newQty === 0) {
            await storage.deleteHolding(holding.id);
          } else {
            await storage.updateHolding(holding.id, { quantity: newQty });
          }

          // Record transaction
          await storage.createTransaction({
            userId,
            stockId,
            type: "sell",
            quantity,
            price: execPrice,
            totalAmount,
            pnl,
          });

          // Create filled order
          const order = await storage.createOrder({
            userId,
            stockId,
            type,
            side,
            quantity,
            price: execPrice,
          });
          await storage.updateOrder(order.id, {
            status: "filled",
            filledPrice: execPrice,
            filledAt: new Date(),
          });

          res.json({ message: "Order filled", order, pnl });
        } else {
          // Limit order
          const order = await storage.createOrder({
            userId,
            stockId,
            type,
            side,
            quantity,
            price,
          });
          res.json({ message: "Limit order placed", order });
        }
      }
    } catch (error) {
      console.error("Order error:", error);
      res.status(500).json({ message: "Failed to place order" });
    }
  });

  app.get("/api/orders/my-orders", requireAuth, async (req, res) => {
    const orders = await storage.getOrdersByUser(req.session.userId!);
    res.json(orders);
  });

  app.post("/api/orders/cancel/:id", requireAuth, async (req, res) => {
    const order = await storage.getOrder(req.params.id);
    if (!order || order.userId !== req.session.userId) {
      return res.status(404).json({ message: "Order not found" });
    }
    if (order.status !== "pending") {
      return res.status(400).json({ message: "Cannot cancel this order" });
    }
    await storage.updateOrder(order.id, { status: "cancelled" });
    res.json({ message: "Order cancelled" });
  });

  // === PORTFOLIO ROUTES ===
  app.get("/api/portfolio/holdings", requireAuth, async (req, res) => {
    const holdings = await storage.getHoldingsWithStock(req.session.userId!);
    res.json(holdings);
  });

  app.get("/api/portfolio/transactions", requireAuth, async (req, res) => {
    const txs = await storage.getTransactionsWithStock(req.session.userId!);
    res.json(txs);
  });

  app.get("/api/portfolio/stats", requireAuth, async (req, res) => {
    const stats = await storage.getPortfolioStats(req.session.userId!);
    res.json(stats);
  });

  // === NEWS ROUTES ===
  app.get("/api/news", requireAuth, async (req, res) => {
    const news = await storage.getNewsWithStock();
    res.json(news);
  });

  // === MARKET CONFIG ROUTES ===
  app.get("/api/market/config", requireAuth, async (req, res) => {
    const config = await storage.getMarketConfig();
    res.json(config);
  });

  // === ADMIN ROUTES ===
  app.put("/api/admin/stock/:id/price", requireAdmin, async (req, res) => {
    const { price } = req.body;
    if (!price || price <= 0) {
      return res.status(400).json({ message: "Invalid price" });
    }
    await storage.updateStock(req.params.id, { currentPrice: price });
    const stock = await storage.getStock(req.params.id);
    io.emit("price-update", stock);
    res.json({ message: "Price updated", stock });
  });

  app.put("/api/admin/stock/:id/freeze", requireAdmin, async (req, res) => {
    const { frozen } = req.body;
    await storage.updateStock(req.params.id, { isFrozen: frozen });
    const stock = await storage.getStock(req.params.id);
    io.emit("price-update", stock);
    res.json({ message: "Stock freeze status updated", stock });
  });

  app.post("/api/admin/news", requireAdmin, async (req, res) => {
    try {
      const { title, content, affectedStockId, impact, severity } = req.body;
      if (!title || !content || !impact || !severity) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      // Calculate price impact if stock is affected
      if (affectedStockId) {
        const stock = await storage.getStock(affectedStockId);
        if (stock) {
          let percentChange = 0;
          const isPositive = impact === "positive";

          if (severity === "low") {
            percentChange = (Math.random() * 2 + 1) * (isPositive ? 1 : -1);
          } else if (severity === "medium") {
            percentChange = (Math.random() * 4 + 3) * (isPositive ? 1 : -1);
          } else {
            percentChange = (Math.random() * 5 + 7) * (isPositive ? 1 : -1);
          }

          // Add variance
          percentChange += (Math.random() - 0.5);

          const newPrice = Math.max(1, stock.currentPrice * (1 + percentChange / 100));
          await storage.updateStock(affectedStockId, { currentPrice: newPrice });
          io.emit("price-update", await storage.getStock(affectedStockId));
        }
      }

      const news = await storage.createNews({
        title,
        content,
        affectedStockId: affectedStockId || null,
        impact,
        severity,
      });

      const newsWithStock = affectedStockId
        ? { ...news, stock: await storage.getStock(affectedStockId) }
        : news;

      io.emit("news-alert", newsWithStock);
      res.json({ message: "News published", news: newsWithStock });
    } catch (error) {
      res.status(500).json({ message: "Failed to publish news" });
    }
  });

  app.post("/api/admin/trigger-event", requireAdmin, async (req, res) => {
    try {
      const { eventType } = req.body;
      const stocks = await storage.getAllStocks();

      const events: Record<string, { title: string; content: string; changes: Record<string, number> }> = {
        rbi_rate_cut: {
          title: "RBI Announces Rate Cut",
          content: "Reserve Bank of India cuts repo rate by 25 basis points, boosting banking and financial sector stocks.",
          changes: { HDFC: 4, IRFC: 3, GROWW: 5 },
        },
        geopolitical_tension: {
          title: "Geopolitical Tensions Rise",
          content: "Escalating global tensions cause market uncertainty. Defense stocks rise, others fall.",
          changes: { HAL: 5, COCHINSHIP: 4, HDFC: -2, ITC: -2, DMART: -3, INDIGO: -4, VARUNBEV: -2, ETERNAL: -3, GROWW: -3 },
        },
        tech_boom: {
          title: "Tech Sector Boom",
          content: "New government initiatives boost technology and digital platforms.",
          changes: { GROWW: 7, ETERNAL: 6, INDIGO: 3 },
        },
        market_crash: {
          title: "Market Correction",
          content: "Global market selloff triggers broad correction across all sectors.",
          changes: { HDFC: -6, VARUNBEV: -5, COCHINSHIP: -8, HAL: -4, IRFC: -5, ITC: -4, ETERNAL: -7, INDIGO: -6, DMART: -5, GROWW: -8 },
        },
      };

      const event = events[eventType];
      if (!event) {
        return res.status(400).json({ message: "Unknown event type" });
      }

      // Apply price changes
      for (const stock of stocks) {
        const change = event.changes[stock.symbol];
        if (change) {
          const variance = (Math.random() - 0.5) * 2;
          const newPrice = Math.max(1, stock.currentPrice * (1 + (change + variance) / 100));
          await storage.updateStock(stock.id, { currentPrice: newPrice });
          io.emit("price-update", await storage.getStock(stock.id));
        }
      }

      // Create news
      const news = await storage.createNews({
        title: event.title,
        content: event.content,
        affectedStockId: null,
        impact: eventType.includes("crash") || eventType.includes("tension") ? "negative" : "positive",
        severity: "high",
      });

      io.emit("news-alert", news);
      res.json({ message: "Event triggered", news });
    } catch (error) {
      res.status(500).json({ message: "Failed to trigger event" });
    }
  });

  app.put("/api/admin/market/status", requireAdmin, async (req, res) => {
    const { isOpen } = req.body;
    await storage.updateMarketConfig({ isOpen });
    io.emit("market-status", { isOpen });
    res.json({ message: `Market ${isOpen ? "opened" : "closed"}` });
  });

  app.put("/api/admin/market/timer", requireAdmin, async (req, res) => {
    const { endTime } = req.body;
    await storage.updateMarketConfig({ marketEndTime: new Date(endTime) });
    io.emit("market-status", { isOpen: true, endTime });
    res.json({ message: "Timer set" });
  });

  // Public rankings endpoint (accessible to all logged-in users)
  app.get("/api/rankings", requireAuth, async (req, res) => {
    const rankings = await storage.getRankings();
    res.json(rankings);
  });

  // Check and execute pending limit orders every 5 seconds
  setInterval(async () => {
    try {
      const config = await storage.getMarketConfig();
      if (!config.isOpen) return;

      const pendingOrders = await storage.getPendingOrders();
      for (const order of pendingOrders) {
        const stock = await storage.getStock(order.stockId);
        if (!stock || stock.isFrozen) continue;

        const shouldFill =
          (order.side === "buy" && stock.currentPrice <= order.price!) ||
          (order.side === "sell" && stock.currentPrice >= order.price!);

        if (shouldFill) {
          const user = await storage.getUser(order.userId);
          if (!user) continue;

          const totalAmount = order.quantity * stock.currentPrice;

          if (order.side === "buy") {
            if (user.currentFunds < totalAmount) continue;

            await storage.updateUserFunds(order.userId, user.currentFunds - totalAmount);

            const holding = await storage.getHolding(order.userId, order.stockId);
            if (holding) {
              const newQty = holding.quantity + order.quantity;
              const newAvg = (holding.avgBuyPrice * holding.quantity + totalAmount) / newQty;
              await storage.updateHolding(holding.id, { quantity: newQty, avgBuyPrice: newAvg });
            } else {
              await storage.createHolding({
                userId: order.userId,
                stockId: order.stockId,
                quantity: order.quantity,
                avgBuyPrice: stock.currentPrice,
              });
            }

            await storage.createTransaction({
              userId: order.userId,
              stockId: order.stockId,
              type: "buy",
              quantity: order.quantity,
              price: stock.currentPrice,
              totalAmount,
              pnl: null,
            });
          } else {
            const holding = await storage.getHolding(order.userId, order.stockId);
            if (!holding || holding.quantity < order.quantity) continue;

            const pnl = (stock.currentPrice - holding.avgBuyPrice) * order.quantity;
            await storage.updateUserFunds(order.userId, user.currentFunds + totalAmount);

            const newQty = holding.quantity - order.quantity;
            if (newQty === 0) {
              await storage.deleteHolding(holding.id);
            } else {
              await storage.updateHolding(holding.id, { quantity: newQty });
            }

            await storage.createTransaction({
              userId: order.userId,
              stockId: order.stockId,
              type: "sell",
              quantity: order.quantity,
              price: stock.currentPrice,
              totalAmount,
              pnl,
            });
          }

          await storage.updateOrder(order.id, {
            status: "filled",
            filledPrice: stock.currentPrice,
            filledAt: new Date(),
          });
        }
      }
    } catch (error) {
      console.error("Limit order check error:", error);
    }
  }, 5000);

  return httpServer;
}
