import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { storage } from "./storage";

const JWT_SECRET = process.env.SESSION_SECRET || "default-secret-key";

export interface AuthUser {
  id: number;
  email: string;
  username: string;
}

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateToken(userId: number): string {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
  }

  static verifyToken(token: string): { userId: number } | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      return { userId: decoded.userId };
    } catch (error) {
      return null;
    }
  }

  static async validateSession(token: string): Promise<AuthUser | null> {
    const decoded = this.verifyToken(token);
    if (!decoded) return null;

    const user = await storage.getUser(decoded.userId);
    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      username: user.username,
    };
  }

  static extractTokenFromSocket(socket: any): string | null {
    const cookie = socket.handshake.headers.cookie;
    if (!cookie) return null;

    const match = cookie.match(/auth_token=([^;]+)/);
    return match ? match[1] : null;
  }
}
