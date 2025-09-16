import type { Express } from "express";
import { Server } from "socket.io";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { storage } from "./storage";
import { registerSchema, loginSchema, contactMessageSchema } from "@shared/schema";

const JWT_SECRET = process.env.SESSION_SECRET || "default-secret-key";
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

// Auth middleware
const authenticateToken = async (req: any, res: any, next: any) => {
  try {
    const token = req.cookies.auth_token;
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await storage.getUser(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

export async function registerRoutes(app: Express, io: Server): Promise<void> {
  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, username, password } = registerSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ message: "Username already taken" });
      }

      // Hash password and create user
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ email, username, passwordHash });

      // Create JWT token
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
      
      res.cookie("auth_token", token, COOKIE_OPTIONS);
      res.status(201).json({ 
        user: { id: user.id, email: user.email, username: user.username },
        message: "Registration successful" 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
      
      res.cookie("auth_token", token, COOKIE_OPTIONS);
      res.json({ 
        user: { id: user.id, email: user.email, username: user.username },
        message: "Login successful" 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie("auth_token", { ...COOKIE_OPTIONS, maxAge: 0 });
    res.json({ message: "Logout successful" });
  });

  app.get("/api/auth/me", authenticateToken, (req: any, res) => {
    const { passwordHash, ...userWithoutPassword } = req.user;
    res.json({ user: userWithoutPassword });
  });

  // Contact form
  app.post("/api/contact", async (req, res) => {
    try {
      const contactData = contactMessageSchema.parse(req.body);
      const message = await storage.createContactMessage(contactData);
      
      res.status(201).json({ 
        message: "Contact message sent successfully",
        id: message.id 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Contact form error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Admin routes
  app.get("/api/admin/contacts", authenticateToken, async (req: any, res) => {
    try {
      // Simple admin check - in production, add proper role-based access
      if (req.user.username !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const contacts = await storage.getAllContactMessages();
      res.json({ contacts });
    } catch (error) {
      console.error("Admin contacts error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Game stats routes
  app.get("/api/game/stats", authenticateToken, async (req: any, res) => {
    try {
      const stats = await storage.getUserStats(req.user.id);
      res.json({ stats });
    } catch (error) {
      console.error("Get stats error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get user profile
  app.get("/api/users/:username", async (req, res) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const stats = await storage.getUserStats(user.id);
      const { passwordHash, ...userWithoutPassword } = user;
      
      res.json({ 
        user: userWithoutPassword,
        stats: stats || {
          totalKills: 0,
          totalDeaths: 0,
          totalMatches: 0,
          totalHeadshots: 0,
          totalDamage: 0,
          totalAccuracy: 0,
          winRate: 0,
        }
      });
    } catch (error) {
      console.error("Get user profile error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Rate limiting middleware for sensitive endpoints
  const rateLimit = (maxRequests: number, windowMs: number) => {
    const requests = new Map();
    
    return (req: any, res: any, next: any) => {
      const ip = req.ip || req.connection.remoteAddress;
      const now = Date.now();
      const windowStart = now - windowMs;
      
      if (!requests.has(ip)) {
        requests.set(ip, []);
      }
      
      const userRequests = requests.get(ip);
      const recentRequests = userRequests.filter((time: number) => time > windowStart);
      
      if (recentRequests.length >= maxRequests) {
        return res.status(429).json({ message: "Too many requests" });
      }
      
      recentRequests.push(now);
      requests.set(ip, recentRequests);
      next();
    };
  };

  // Apply rate limiting to auth routes
  app.use("/api/auth/login", rateLimit(5, 15 * 60 * 1000)); // 5 requests per 15 minutes
  app.use("/api/auth/register", rateLimit(3, 15 * 60 * 1000)); // 3 requests per 15 minutes
  app.use("/api/contact", rateLimit(5, 60 * 60 * 1000)); // 5 requests per hour
}
