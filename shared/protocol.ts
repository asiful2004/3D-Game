import { Vector3, Player, Bullet, GameState, MatchResult } from './types';

// Client to Server Messages
export interface ClientMessage {
  type: string;
  data: any;
  timestamp: number;
}

export interface PlayerMoveMessage extends ClientMessage {
  type: 'player_move';
  data: {
    position: Vector3;
    rotation: Vector3;
    velocity: Vector3;
  };
}

export interface PlayerShootMessage extends ClientMessage {
  type: 'player_shoot';
  data: {
    position: Vector3;
    direction: Vector3;
    weaponType: string;
  };
}

export interface PlayerReloadMessage extends ClientMessage {
  type: 'player_reload';
  data: {
    weaponType: string;
  };
}

export interface JoinGameMessage extends ClientMessage {
  type: 'join_game';
  data: {
    username: string;
  };
}

export interface LeaveGameMessage extends ClientMessage {
  type: 'leave_game';
  data: {};
}

// Server to Client Messages
export interface ServerMessage {
  type: string;
  data: any;
  timestamp: number;
}

export interface GameStateMessage extends ServerMessage {
  type: 'game_state';
  data: {
    players: Record<string, Player>;
    bullets: Record<string, Bullet>;
    matchInfo: {
      id: string;
      startTime: number;
      endTime?: number;
      status: 'waiting' | 'active' | 'ended';
      targetScore: number;
      timeLimit: number;
    };
  };
}

export interface PlayerJoinedMessage extends ServerMessage {
  type: 'player_joined';
  data: {
    player: Player;
  };
}

export interface PlayerLeftMessage extends ServerMessage {
  type: 'player_left';
  data: {
    playerId: string;
  };
}

export interface PlayerHitMessage extends ServerMessage {
  type: 'player_hit';
  data: {
    targetId: string;
    shooterId: string;
    damage: number;
    isHeadshot: boolean;
    newHealth: number;
  };
}

export interface PlayerKillMessage extends ServerMessage {
  type: 'player_kill';
  data: {
    killerId: string;
    victimId: string;
    isHeadshot: boolean;
    weapon: string;
    killerScore: number;
    victimScore: number;
  };
}

export interface BulletSpawnMessage extends ServerMessage {
  type: 'bullet_spawn';
  data: {
    bullet: Bullet;
  };
}

export interface BulletRemoveMessage extends ServerMessage {
  type: 'bullet_remove';
  data: {
    bulletId: string;
  };
}

export interface MatchEndMessage extends ServerMessage {
  type: 'match_end';
  data: {
    result: MatchResult;
  };
}

export interface ErrorMessage extends ServerMessage {
  type: 'error';
  data: {
    message: string;
    code?: string;
  };
}

export interface RoomFullMessage extends ServerMessage {
  type: 'room_full';
  data: {
    message: string;
  };
}

export interface ServerReconciliationMessage extends ServerMessage {
  type: 'server_reconciliation';
  data: {
    playerId: string;
    authoritative_position: Vector3;
    authoritative_rotation: Vector3;
    timestamp: number;
  };
}

// Message type union
export type ClientMessageType = 
  | PlayerMoveMessage 
  | PlayerShootMessage 
  | PlayerReloadMessage 
  | JoinGameMessage 
  | LeaveGameMessage;

export type ServerMessageType = 
  | GameStateMessage 
  | PlayerJoinedMessage 
  | PlayerLeftMessage 
  | PlayerHitMessage 
  | PlayerKillMessage 
  | BulletSpawnMessage 
  | BulletRemoveMessage 
  | MatchEndMessage 
  | ErrorMessage 
  | RoomFullMessage 
  | ServerReconciliationMessage;
