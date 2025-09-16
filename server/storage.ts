import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { eq, desc, sql } from "drizzle-orm";
import { 
  users, 
  contactMessages, 
  matches, 
  userMatches, 
  userStats,
  sessions,
  type User, 
  type InsertUser, 
  type ContactMessage, 
  type InsertContactMessage,
  type Match,
  type UserMatch,
  type UserStats,
  type Session,
} from "@shared/schema";

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});

const db = drizzle(pool);

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Contact methods
  createContactMessage(message: InsertContactMessage): Promise<ContactMessage>;
  getAllContactMessages(): Promise<ContactMessage[]>;
  
  // Match methods
  createMatch(match: Partial<Match>): Promise<Match>;
  getMatch(id: number): Promise<Match | undefined>;
  getRecentMatches(limit?: number): Promise<Match[]>;
  
  // User match methods
  createUserMatch(userMatch: Partial<UserMatch>): Promise<UserMatch>;
  getUserMatches(userId: number): Promise<UserMatch[]>;
  
  // User stats methods
  getUserStats(userId: number): Promise<UserStats | undefined>;
  updateUserStats(userId: number, stats: Partial<UserStats>): Promise<UserStats>;
  
  // Session methods
  createSession(userId: number, token: string, expiresAt: Date): Promise<Session>;
  getSession(token: string): Promise<Session | undefined>;
  deleteSession(token: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(users).values(user).returning();
    const newUser = result[0];
    
    // Create initial user stats
    await db.insert(userStats).values({
      userId: newUser.id,
      totalKills: 0,
      totalDeaths: 0,
      totalMatches: 0,
      totalHeadshots: 0,
      totalDamage: 0,
      totalAccuracy: 0,
      winRate: 0,
    });
    
    return newUser;
  }

  // Contact methods
  async createContactMessage(message: InsertContactMessage): Promise<ContactMessage> {
    const result = await db.insert(contactMessages).values(message).returning();
    return result[0];
  }

  async getAllContactMessages(): Promise<ContactMessage[]> {
    return db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
  }

  // Match methods
  async createMatch(match: Partial<Match>): Promise<Match> {
    const result = await db.insert(matches).values({
      startedAt: new Date(),
      winner: match.winner,
      map: match.map || 'arena1',
      maxPlayers: match.maxPlayers || 10,
      duration: match.duration,
      endedAt: match.endedAt,
    }).returning();
    return result[0];
  }

  async getMatch(id: number): Promise<Match | undefined> {
    const result = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
    return result[0];
  }

  async getRecentMatches(limit: number = 10): Promise<Match[]> {
    return db.select().from(matches)
      .orderBy(desc(matches.startedAt))
      .limit(limit);
  }

  // User match methods
  async createUserMatch(userMatch: Partial<UserMatch>): Promise<UserMatch> {
    const result = await db.insert(userMatches).values({
      userId: userMatch.userId!,
      matchId: userMatch.matchId!,
      kills: userMatch.kills || 0,
      deaths: userMatch.deaths || 0,
      headshots: userMatch.headshots || 0,
      accuracy: userMatch.accuracy || 0,
      damage: userMatch.damage || 0,
      placement: userMatch.placement,
    }).returning();
    return result[0];
  }

  async getUserMatches(userId: number): Promise<UserMatch[]> {
    return db.select().from(userMatches)
      .where(eq(userMatches.userId, userId))
      .orderBy(desc(userMatches.id));
  }

  // User stats methods
  async getUserStats(userId: number): Promise<UserStats | undefined> {
    const result = await db.select().from(userStats).where(eq(userStats.userId, userId)).limit(1);
    return result[0];
  }

  async updateUserStats(userId: number, newStats: Partial<UserStats>): Promise<UserStats> {
    const existingStats = await this.getUserStats(userId);
    
    if (!existingStats) {
      // Create new stats if none exist
      const result = await db.insert(userStats).values({
        userId,
        totalKills: newStats.totalKills || 0,
        totalDeaths: newStats.totalDeaths || 0,
        totalMatches: newStats.totalMatches || 0,
        totalHeadshots: newStats.totalHeadshots || 0,
        totalDamage: newStats.totalDamage || 0,
        totalAccuracy: newStats.totalAccuracy || 0,
        winRate: newStats.winRate || 0,
      }).returning();
      return result[0];
    }

    // Update existing stats (additive)
    const result = await db.update(userStats)
      .set({
        totalKills: existingStats.totalKills + (newStats.totalKills || 0),
        totalDeaths: existingStats.totalDeaths + (newStats.totalDeaths || 0),
        totalMatches: existingStats.totalMatches + (newStats.totalMatches || 0),
        totalHeadshots: existingStats.totalHeadshots + (newStats.totalHeadshots || 0),
        totalDamage: existingStats.totalDamage + (newStats.totalDamage || 0),
        totalAccuracy: newStats.totalAccuracy !== undefined ? 
          (existingStats.totalAccuracy + newStats.totalAccuracy) / 2 : existingStats.totalAccuracy,
        winRate: newStats.winRate !== undefined ? 
          (existingStats.winRate + newStats.winRate) / 2 : existingStats.winRate,
        updatedAt: new Date(),
      })
      .where(eq(userStats.userId, userId))
      .returning();
    
    return result[0];
  }

  // Session methods
  async createSession(userId: number, token: string, expiresAt: Date): Promise<Session> {
    const result = await db.insert(sessions).values({
      userId,
      token,
      expiresAt,
    }).returning();
    return result[0];
  }

  async getSession(token: string): Promise<Session | undefined> {
    const result = await db.select().from(sessions)
      .where(eq(sessions.token, token))
      .limit(1);
    return result[0];
  }

  async deleteSession(token: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.token, token));
  }

  // Cleanup expired sessions
  async cleanupExpiredSessions(): Promise<void> {
    await db.delete(sessions).where(sql`expires_at < NOW()`);
  }
}

// In-memory storage for development/testing
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private contacts: Map<number, ContactMessage>;
  private matches: Map<number, Match>;
  private userMatches: Map<number, UserMatch>;
  private stats: Map<number, UserStats>;
  private sessions: Map<string, Session>;
  private currentId: number;

  constructor() {
    this.users = new Map();
    this.contacts = new Map();
    this.matches = new Map();
    this.userMatches = new Map();
    this.stats = new Map();
    this.sessions = new Map();
    this.currentId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: new Date() 
    };
    this.users.set(id, user);
    
    // Create initial stats
    this.stats.set(id, {
      id: this.currentId++,
      userId: id,
      totalKills: 0,
      totalDeaths: 0,
      totalMatches: 0,
      totalHeadshots: 0,
      totalDamage: 0,
      totalAccuracy: 0,
      winRate: 0,
      updatedAt: new Date(),
    });
    
    return user;
  }

  async createContactMessage(message: InsertContactMessage): Promise<ContactMessage> {
    const id = this.currentId++;
    const contact: ContactMessage = {
      ...message,
      id,
      createdAt: new Date(),
    };
    this.contacts.set(id, contact);
    return contact;
  }

  async getAllContactMessages(): Promise<ContactMessage[]> {
    return Array.from(this.contacts.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createMatch(match: Partial<Match>): Promise<Match> {
    const id = this.currentId++;
    const newMatch: Match = {
      id,
      startedAt: new Date(),
      endedAt: match.endedAt || null,
      winner: match.winner || null,
      map: match.map || 'arena1',
      maxPlayers: match.maxPlayers || 10,
      duration: match.duration || null,
    };
    this.matches.set(id, newMatch);
    return newMatch;
  }

  async getMatch(id: number): Promise<Match | undefined> {
    return this.matches.get(id);
  }

  async getRecentMatches(limit: number = 10): Promise<Match[]> {
    return Array.from(this.matches.values())
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
      .slice(0, limit);
  }

  async createUserMatch(userMatch: Partial<UserMatch>): Promise<UserMatch> {
    const id = this.currentId++;
    const newUserMatch: UserMatch = {
      id,
      userId: userMatch.userId!,
      matchId: userMatch.matchId!,
      kills: userMatch.kills || 0,
      deaths: userMatch.deaths || 0,
      headshots: userMatch.headshots || 0,
      accuracy: userMatch.accuracy || 0,
      damage: userMatch.damage || 0,
      placement: userMatch.placement || null,
    };
    this.userMatches.set(id, newUserMatch);
    return newUserMatch;
  }

  async getUserMatches(userId: number): Promise<UserMatch[]> {
    return Array.from(this.userMatches.values()).filter(um => um.userId === userId);
  }

  async getUserStats(userId: number): Promise<UserStats | undefined> {
    return this.stats.get(userId);
  }

  async updateUserStats(userId: number, newStats: Partial<UserStats>): Promise<UserStats> {
    const existing = this.stats.get(userId);
    
    if (!existing) {
      const stats: UserStats = {
        id: this.currentId++,
        userId,
        totalKills: newStats.totalKills || 0,
        totalDeaths: newStats.totalDeaths || 0,
        totalMatches: newStats.totalMatches || 0,
        totalHeadshots: newStats.totalHeadshots || 0,
        totalDamage: newStats.totalDamage || 0,
        totalAccuracy: newStats.totalAccuracy || 0,
        winRate: newStats.winRate || 0,
        updatedAt: new Date(),
      };
      this.stats.set(userId, stats);
      return stats;
    }

    const updated: UserStats = {
      ...existing,
      totalKills: existing.totalKills + (newStats.totalKills || 0),
      totalDeaths: existing.totalDeaths + (newStats.totalDeaths || 0),
      totalMatches: existing.totalMatches + (newStats.totalMatches || 0),
      totalHeadshots: existing.totalHeadshots + (newStats.totalHeadshots || 0),
      totalDamage: existing.totalDamage + (newStats.totalDamage || 0),
      totalAccuracy: newStats.totalAccuracy !== undefined ? 
        (existing.totalAccuracy + newStats.totalAccuracy) / 2 : existing.totalAccuracy,
      winRate: newStats.winRate !== undefined ? 
        (existing.winRate + newStats.winRate) / 2 : existing.winRate,
      updatedAt: new Date(),
    };

    this.stats.set(userId, updated);
    return updated;
  }

  async createSession(userId: number, token: string, expiresAt: Date): Promise<Session> {
    const session: Session = {
      id: this.currentId++,
      userId,
      token,
      expiresAt,
      createdAt: new Date(),
    };
    this.sessions.set(token, session);
    return session;
  }

  async getSession(token: string): Promise<Session | undefined> {
    return this.sessions.get(token);
  }

  async deleteSession(token: string): Promise<void> {
    this.sessions.delete(token);
  }
}

// Use database storage in production, memory storage in development
export const storage: IStorage = process.env.DATABASE_URL ? 
  new DatabaseStorage() : 
  new MemStorage();
