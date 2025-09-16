export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Player {
  id: string;
  username: string;
  position: Vector3;
  rotation: Vector3;
  health: number;
  armor: number;
  ammo: number;
  kills: number;
  deaths: number;
  isBot: boolean;
  lastSeen: number;
}

export interface Bullet {
  id: string;
  playerId: string;
  position: Vector3;
  direction: Vector3;
  speed: number;
  damage: number;
  timestamp: number;
}

export interface GameState {
  players: Map<string, Player>;
  bullets: Map<string, Bullet>;
  matchId: string;
  startTime: number;
  endTime?: number;
  maxPlayers: number;
  targetScore: number;
  timeLimit: number; // in seconds
  status: 'waiting' | 'active' | 'ended';
}

export interface MatchResult {
  winner: string;
  finalScores: { playerId: string; kills: number; deaths: number }[];
  duration: number;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  createdAt: Date;
}

export interface User {
  id: number;
  email: string;
  username: string;
  createdAt: Date;
  stats: UserStats;
}

export interface UserStats {
  totalKills: number;
  totalDeaths: number;
  totalMatches: number;
  headshotPercentage: number;
  accuracy: number;
  averageDamage: number;
}

export interface WeaponStats {
  damage: number;
  fireRate: number; // rounds per minute
  recoilPattern: Vector3[];
  spreadIncrease: number;
  reloadTime: number;
  maxAmmo: number;
}

export interface BotConfig {
  difficulty: 'easy' | 'medium' | 'hard';
  aimAccuracy: number; // 0-1
  reactionTime: number; // milliseconds
  aggressiveness: number; // 0-1
  movementSpeed: number;
}

// Re-export protocol types for convenience
export {
  ClientMessageType,
  ServerMessageType,
  PlayerMoveMessage,
  PlayerShootMessage,
  PlayerReloadMessage,
  JoinGameMessage,
  LeaveGameMessage,
  GameStateMessage,
  PlayerJoinedMessage,
  PlayerLeftMessage,
  PlayerHitMessage,
  PlayerKillMessage,
  BulletSpawnMessage,
  BulletRemoveMessage,
  MatchEndMessage,
  ErrorMessage,
  RoomFullMessage,
  ServerReconciliationMessage
} from './protocol';
