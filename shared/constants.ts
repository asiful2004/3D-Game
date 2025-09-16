import { WeaponStats, BotConfig } from './types';

export const GAME_CONFIG = {
  TICK_RATE: 60,
  SNAPSHOT_RATE: 20,
  MAX_PLAYERS: 10,
  MIN_PLAYERS_FOR_BOTS: 6,
  TARGET_SCORE: 20,
  TIME_LIMIT: 600, // 10 minutes
  SPAWN_PROTECTION_TIME: 1000, // 1 second
  MULTI_KILL_WINDOW: 6000, // 6 seconds
  MAX_BULLETS: 100,
  ARENA_SIZE: { x: 50, z: 50, y: 20 },
  PLAYER_HEIGHT: 1.8,
  PLAYER_RADIUS: 0.5,
  MOVEMENT_SPEED: 5,
  JUMP_FORCE: 8,
  GRAVITY: -20,
} as const;

export const WEAPON_CONFIGS: Record<string, WeaponStats> = {
  rifle: {
    damage: 34, // 3 body shots, 1 headshot
    fireRate: 600, // 10 rounds per second
    recoilPattern: [
      { x: 0, y: 0.1, z: 0 },
      { x: -0.05, y: 0.15, z: 0 },
      { x: 0.08, y: 0.2, z: 0 },
      { x: -0.1, y: 0.25, z: 0 },
      { x: 0.12, y: 0.3, z: 0 },
    ],
    spreadIncrease: 0.02,
    reloadTime: 2500,
    maxAmmo: 30,
  },
  pistol: {
    damage: 25, // 4-5 body shots, 2 headshots
    fireRate: 300, // 5 rounds per second
    recoilPattern: [
      { x: 0, y: 0.05, z: 0 },
      { x: -0.02, y: 0.08, z: 0 },
      { x: 0.03, y: 0.1, z: 0 },
    ],
    spreadIncrease: 0.015,
    reloadTime: 1800,
    maxAmmo: 12,
  },
} as const;

export const BOT_CONFIGS: Record<string, BotConfig> = {
  easy: {
    difficulty: 'easy',
    aimAccuracy: 0.3,
    reactionTime: 800,
    aggressiveness: 0.4,
    movementSpeed: 0.8,
  },
  medium: {
    difficulty: 'medium',
    aimAccuracy: 0.6,
    reactionTime: 500,
    aggressiveness: 0.6,
    movementSpeed: 1.0,
  },
  hard: {
    difficulty: 'hard',
    aimAccuracy: 0.85,
    reactionTime: 200,
    aggressiveness: 0.8,
    movementSpeed: 1.2,
  },
} as const;

export const CONTROLS = {
  FORWARD: 'forward',
  BACKWARD: 'backward',
  LEFT: 'left',
  RIGHT: 'right',
  JUMP: 'jump',
  FIRE: 'fire',
  ADS: 'ads',
  RELOAD: 'reload',
  SPRINT: 'sprint',
} as const;

export const SPAWN_POINTS = [
  { x: -20, y: 2, z: -20 },
  { x: 20, y: 2, z: -20 },
  { x: -20, y: 2, z: 20 },
  { x: 20, y: 2, z: 20 },
  { x: 0, y: 2, z: -20 },
  { x: 0, y: 2, z: 20 },
  { x: -20, y: 2, z: 0 },
  { x: 20, y: 2, z: 0 },
  { x: 0, y: 2, z: 0 },
  { x: -10, y: 2, z: -10 },
] as const;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
  },
  CONTACT: '/api/contact',
  ADMIN: {
    CONTACTS: '/api/admin/contacts',
  },
  GAME: {
    JOIN: '/api/game/join',
    LEAVE: '/api/game/leave',
    STATS: '/api/game/stats',
  },
} as const;
