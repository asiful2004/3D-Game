import { Server, Socket } from "socket.io";
import { AuthService } from "./auth";
import { Matchmaking } from "./matchmaking";
import { BotAI } from "./botAI";
import { 
  Player, 
  Bullet, 
  GameState, 
  Vector3,
  ClientMessageType,
  ServerMessageType,
  PlayerMoveMessage,
  PlayerShootMessage,
  PlayerReloadMessage,
  JoinGameMessage,
  LeaveGameMessage
} from "@shared/types";
import { GAME_CONFIG, WEAPON_CONFIGS, SPAWN_POINTS } from "@shared/constants";
import { storage } from "./storage";

interface GameRoom {
  id: string;
  players: Map<string, Player>;
  bullets: Map<string, Bullet>;
  bots: Map<string, BotAI>;
  gameState: GameState;
  lastTick: number;
  tickInterval: NodeJS.Timeout;
  isActive: boolean;
}

export class GameServer {
  private io: Server;
  private matchmaking: Matchmaking;
  private rooms: Map<string, GameRoom> = new Map();
  private playerRooms: Map<string, string> = new Map();

  constructor(io: Server, matchmaking: Matchmaking) {
    this.io = io;
    this.matchmaking = matchmaking;
    this.setupSocketHandlers();
  }

  private setupSocketHandlers() {
    this.io.on("connection", (socket: Socket) => {
      console.log(`Socket connected: ${socket.id}`);

      // Authenticate socket connection
      socket.on("authenticate", async (data) => {
        try {
          const token = data.token || AuthService.extractTokenFromSocket(socket);
          if (!token) {
            socket.emit("auth_error", { message: "No token provided" });
            return;
          }

          const user = await AuthService.validateSession(token);
          if (!user) {
            socket.emit("auth_error", { message: "Invalid token" });
            return;
          }

          (socket as any).user = user;
          socket.emit("authenticated", { user });
        } catch (error) {
          console.error("Authentication error:", error);
          socket.emit("auth_error", { message: "Authentication failed" });
        }
      });

      // Game message handling
      socket.on("game_message", (message: ClientMessageType) => {
        this.handleGameMessage(socket, message);
      });

      // Disconnect handling
      socket.on("disconnect", () => {
        this.handlePlayerDisconnect(socket);
      });
    });
  }

  private async handleGameMessage(socket: Socket, message: ClientMessageType) {
    const user = (socket as any).user;
    if (!user) {
      socket.emit("error", { message: "Not authenticated" });
      return;
    }

    try {
      switch (message.type) {
        case "join_game":
          await this.handleJoinGame(socket, message as JoinGameMessage);
          break;
        case "leave_game":
          this.handleLeaveGame(socket, message as LeaveGameMessage);
          break;
        case "player_move":
          this.handlePlayerMove(socket, message as PlayerMoveMessage);
          break;
        case "player_shoot":
          this.handlePlayerShoot(socket, message as PlayerShootMessage);
          break;
        case "player_reload":
          this.handlePlayerReload(socket, message as PlayerReloadMessage);
          break;
        default:
          console.warn(`Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error("Error handling game message:", error);
      socket.emit("error", { message: "Game error occurred" });
    }
  }

  private async handleJoinGame(socket: Socket, message: JoinGameMessage) {
    const user = (socket as any).user;
    const roomId = this.matchmaking.findOrCreateRoom();
    
    let room = this.rooms.get(roomId);
    if (!room) {
      room = this.createRoom(roomId);
    }

    // Check if room is full
    if (room.players.size >= GAME_CONFIG.MAX_PLAYERS) {
      socket.emit("room_full", { message: "Room is full" });
      return;
    }

    // Remove player from previous room if exists
    const previousRoomId = this.playerRooms.get(socket.id);
    if (previousRoomId) {
      this.removePlayerFromRoom(socket.id, previousRoomId);
    }

    // Create player
    const spawnPoint = this.getRandomSpawnPoint();
    const player: Player = {
      id: socket.id,
      username: user.username,
      position: spawnPoint,
      rotation: { x: 0, y: 0, z: 0 },
      health: 100,
      armor: 0,
      ammo: WEAPON_CONFIGS.rifle.maxAmmo,
      kills: 0,
      deaths: 0,
      isBot: false,
      lastSeen: Date.now(),
    };

    // Add player to room
    room.players.set(socket.id, player);
    this.playerRooms.set(socket.id, roomId);
    socket.join(roomId);

    // Manage bots
    this.manageBots(room);

    // Notify players
    this.io.to(roomId).emit("player_joined", { player });
    
    // Send initial game state to new player
    socket.emit("game_state", {
      players: Object.fromEntries(room.players),
      bullets: Object.fromEntries(room.bullets),
      matchInfo: {
        id: room.gameState.matchId,
        startTime: room.gameState.startTime,
        endTime: room.gameState.endTime,
        status: room.gameState.status,
        targetScore: room.gameState.targetScore,
        timeLimit: room.gameState.timeLimit,
      },
    });

    console.log(`Player ${user.username} joined room ${roomId}`);
  }

  private handleLeaveGame(socket: Socket, message: LeaveGameMessage) {
    const roomId = this.playerRooms.get(socket.id);
    if (roomId) {
      this.removePlayerFromRoom(socket.id, roomId);
    }
  }

  private handlePlayerMove(socket: Socket, message: PlayerMoveMessage) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;

    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.get(socket.id);
    if (!player) return;

    // Basic anti-cheat: validate movement speed
    const maxSpeed = GAME_CONFIG.MOVEMENT_SPEED * 1.5; // Allow some tolerance
    const distance = this.calculateDistance(player.position, message.data.position);
    const timeDelta = (Date.now() - player.lastSeen) / 1000;
    const speed = distance / timeDelta;

    if (speed > maxSpeed) {
      // Server reconciliation - send authoritative position
      socket.emit("server_reconciliation", {
        playerId: socket.id,
        authoritative_position: player.position,
        authoritative_rotation: player.rotation,
        timestamp: Date.now(),
      });
      return;
    }

    // Update player position
    player.position = message.data.position;
    player.rotation = message.data.rotation;
    player.lastSeen = Date.now();

    // Broadcast to other players (excluding sender)
    socket.to(roomId).emit("player_move", {
      playerId: socket.id,
      position: player.position,
      rotation: player.rotation,
    });
  }

  private handlePlayerShoot(socket: Socket, message: PlayerShootMessage) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;

    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.get(socket.id);
    if (!player || player.ammo <= 0) return;

    // Create bullet
    const bullet: Bullet = {
      id: `${socket.id}_${Date.now()}`,
      playerId: socket.id,
      position: { ...message.data.position },
      direction: { ...message.data.direction },
      speed: 100, // units per second
      damage: WEAPON_CONFIGS[message.data.weaponType]?.damage || 25,
      timestamp: Date.now(),
    };

    // Consume ammo
    player.ammo--;

    // Add bullet to room
    room.bullets.set(bullet.id, bullet);

    // Broadcast bullet spawn
    this.io.to(roomId).emit("bullet_spawn", { bullet });

    // Schedule bullet removal and hit detection
    setTimeout(() => {
      this.processBulletHit(roomId, bullet);
    }, 50); // Check for hits after 50ms
  }

  private handlePlayerReload(socket: Socket, message: PlayerReloadMessage) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;

    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.get(socket.id);
    if (!player) return;

    const weaponConfig = WEAPON_CONFIGS[message.data.weaponType];
    if (!weaponConfig) return;

    // Start reload process
    setTimeout(() => {
      if (room.players.has(socket.id)) {
        player.ammo = weaponConfig.maxAmmo;
        socket.emit("reload_complete", { ammo: player.ammo });
      }
    }, weaponConfig.reloadTime);
  }

  private processBulletHit(roomId: string, bullet: Bullet) {
    const room = this.rooms.get(roomId);
    if (!room) return;

    // Remove bullet
    room.bullets.delete(bullet.id);
    this.io.to(roomId).emit("bullet_remove", { bulletId: bullet.id });

    // Check for player hits
    for (const [playerId, player] of room.players) {
      if (playerId === bullet.playerId) continue; // Don't hit self

      const distance = this.calculateDistance(bullet.position, player.position);
      if (distance <= GAME_CONFIG.PLAYER_RADIUS) {
        // Hit detected
        const isHeadshot = bullet.position.y > player.position.y + 1.5; // Simple headshot detection
        const damage = isHeadshot ? bullet.damage * 2 : bullet.damage;
        
        player.health -= damage;

        this.io.to(roomId).emit("player_hit", {
          targetId: playerId,
          shooterId: bullet.playerId,
          damage,
          isHeadshot,
          newHealth: player.health,
        });

        // Check for kill
        if (player.health <= 0) {
          this.handlePlayerKill(room, bullet.playerId, playerId, isHeadshot);
        }
        break;
      }
    }
  }

  private async handlePlayerKill(room: GameRoom, killerId: string, victimId: string, isHeadshot: boolean) {
    const killer = room.players.get(killerId);
    const victim = room.players.get(victimId);

    if (!killer || !victim) return;

    // Update scores
    killer.kills++;
    victim.deaths++;

    // Respawn victim
    victim.health = 100;
    victim.position = this.getRandomSpawnPoint();

    // Broadcast kill event
    this.io.to(room.id).emit("player_kill", {
      killerId,
      victimId,
      isHeadshot,
      weapon: "rifle",
      killerScore: killer.kills,
      victimScore: victim.kills,
    });

    // Check win condition
    if (killer.kills >= GAME_CONFIG.TARGET_SCORE) {
      await this.endMatch(room, killerId);
    }
  }

  private async endMatch(room: GameRoom, winnerId: string) {
    room.gameState.status = 'ended';
    room.gameState.endTime = Date.now();

    const winner = room.players.get(winnerId);
    if (!winner) return;

    // Calculate final scores
    const finalScores = Array.from(room.players.values()).map(player => ({
      playerId: player.id,
      kills: player.kills,
      deaths: player.deaths,
    }));

    // Save match to database
    try {
      const match = await storage.createMatch({
        winner: winner.username,
        map: 'arena1',
        maxPlayers: GAME_CONFIG.MAX_PLAYERS,
        duration: Math.floor((room.gameState.endTime - room.gameState.startTime) / 1000),
      });

      // Save user match data
      for (const player of room.players.values()) {
        if (!player.isBot) {
          const user = await storage.getUserByUsername(player.username);
          if (user) {
            await storage.createUserMatch({
              userId: user.id,
              matchId: match.id,
              kills: player.kills,
              deaths: player.deaths,
              headshots: 0, // TODO: track headshots
              accuracy: 0.75, // TODO: calculate accuracy
              damage: player.kills * 35, // Estimated damage
              placement: player.id === winnerId ? 1 : 2,
            });

            // Update user stats
            await storage.updateUserStats(user.id, {
              totalKills: player.kills,
              totalDeaths: player.deaths,
              totalMatches: 1,
              totalHeadshots: 0,
              totalDamage: player.kills * 35,
              totalAccuracy: 0.75,
              winRate: player.id === winnerId ? 1 : 0,
            });
          }
        }
      }
    } catch (error) {
      console.error("Error saving match data:", error);
    }

    // Broadcast match end
    this.io.to(room.id).emit("match_end", {
      result: {
        winner: winner.username,
        finalScores,
        duration: Math.floor((room.gameState.endTime - room.gameState.startTime) / 1000),
      },
    });

    // Clean up room after delay
    setTimeout(() => {
      this.cleanupRoom(room.id);
    }, 10000); // 10 seconds delay
  }

  private handlePlayerDisconnect(socket: Socket) {
    const roomId = this.playerRooms.get(socket.id);
    if (roomId) {
      this.removePlayerFromRoom(socket.id, roomId);
    }
    console.log(`Socket disconnected: ${socket.id}`);
  }

  private removePlayerFromRoom(socketId: string, roomId: string) {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.players.delete(socketId);
    this.playerRooms.delete(socketId);

    // Notify other players
    this.io.to(roomId).emit("player_left", { playerId: socketId });

    // Manage bots after player leaves
    this.manageBots(room);

    // Cleanup room if empty
    if (room.players.size === 0 && room.bots.size === 0) {
      this.cleanupRoom(roomId);
    }
  }

  private createRoom(roomId: string): GameRoom {
    const room: GameRoom = {
      id: roomId,
      players: new Map(),
      bullets: new Map(),
      bots: new Map(),
      gameState: {
        players: new Map(),
        bullets: new Map(),
        matchId: roomId,
        startTime: Date.now(),
        maxPlayers: GAME_CONFIG.MAX_PLAYERS,
        targetScore: GAME_CONFIG.TARGET_SCORE,
        timeLimit: GAME_CONFIG.TIME_LIMIT,
        status: 'waiting',
      },
      lastTick: Date.now(),
      tickInterval: setInterval(() => this.tickRoom(roomId), 1000 / GAME_CONFIG.TICK_RATE),
      isActive: true,
    };

    this.rooms.set(roomId, room);
    return room;
  }

  private manageBots(room: GameRoom) {
    const totalPlayers = room.players.size + room.bots.size;
    const realPlayers = room.players.size;

    // Add bots if needed
    if (realPlayers > 0 && totalPlayers < GAME_CONFIG.MIN_PLAYERS_FOR_BOTS) {
      const botsNeeded = GAME_CONFIG.MIN_PLAYERS_FOR_BOTS - totalPlayers;
      for (let i = 0; i < botsNeeded; i++) {
        this.addBot(room);
      }
    }

    // Remove excess bots if too many real players
    if (realPlayers > GAME_CONFIG.MIN_PLAYERS_FOR_BOTS) {
      const botsToRemove = Math.min(room.bots.size, realPlayers - GAME_CONFIG.MIN_PLAYERS_FOR_BOTS);
      const botIds = Array.from(room.bots.keys()).slice(0, botsToRemove);
      botIds.forEach(botId => {
        room.bots.delete(botId);
        room.players.delete(botId);
        this.io.to(room.id).emit("player_left", { playerId: botId });
      });
    }
  }

  private addBot(room: GameRoom) {
    const botId = `bot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const spawnPoint = this.getRandomSpawnPoint();
    
    const botPlayer: Player = {
      id: botId,
      username: `Bot${room.bots.size + 1}`,
      position: spawnPoint,
      rotation: { x: 0, y: 0, z: 0 },
      health: 100,
      armor: 0,
      ammo: WEAPON_CONFIGS.rifle.maxAmmo,
      kills: 0,
      deaths: 0,
      isBot: true,
      lastSeen: Date.now(),
    };

    const bot = new BotAI(botId, botPlayer, 'medium');
    
    room.players.set(botId, botPlayer);
    room.bots.set(botId, bot);

    this.io.to(room.id).emit("player_joined", { player: botPlayer });
  }

  private tickRoom(roomId: string) {
    const room = this.rooms.get(roomId);
    if (!room || !room.isActive) return;

    const now = Date.now();
    const deltaTime = (now - room.lastTick) / 1000;
    room.lastTick = now;

    // Update bots
    for (const [botId, bot] of room.bots) {
      const botPlayer = room.players.get(botId);
      if (botPlayer) {
        bot.update(deltaTime, Array.from(room.players.values()), room);
      }
    }

    // Update bullets
    for (const [bulletId, bullet] of room.bullets) {
      bullet.position.x += bullet.direction.x * bullet.speed * deltaTime;
      bullet.position.y += bullet.direction.y * bullet.speed * deltaTime;
      bullet.position.z += bullet.direction.z * bullet.speed * deltaTime;

      // Remove old bullets
      if (now - bullet.timestamp > 5000) { // 5 second lifetime
        room.bullets.delete(bulletId);
        this.io.to(roomId).emit("bullet_remove", { bulletId });
      }
    }

    // Check time limit
    if (room.gameState.status === 'waiting' && room.players.size >= 2) {
      room.gameState.status = 'active';
    }

    if (room.gameState.status === 'active' && now - room.gameState.startTime > GAME_CONFIG.TIME_LIMIT * 1000) {
      // Time limit reached - find winner
      let winnerId = '';
      let maxKills = -1;
      for (const [playerId, player] of room.players) {
        if (player.kills > maxKills) {
          maxKills = player.kills;
          winnerId = playerId;
        }
      }
      if (winnerId) {
        this.endMatch(room, winnerId);
      }
    }

    // Send periodic game state updates
    if (now % 50 < 16) { // Approximately 20Hz
      this.io.to(roomId).emit("game_state", {
        players: Object.fromEntries(room.players),
        bullets: Object.fromEntries(room.bullets),
        matchInfo: {
          id: room.gameState.matchId,
          startTime: room.gameState.startTime,
          endTime: room.gameState.endTime,
          status: room.gameState.status,
          targetScore: room.gameState.targetScore,
          timeLimit: room.gameState.timeLimit,
        },
      });
    }
  }

  private cleanupRoom(roomId: string) {
    const room = this.rooms.get(roomId);
    if (!room) return;

    clearInterval(room.tickInterval);
    room.isActive = false;
    this.rooms.delete(roomId);

    // Remove all players from this room
    for (const [socketId] of room.players) {
      this.playerRooms.delete(socketId);
    }

    console.log(`Room ${roomId} cleaned up`);
  }

  private getRandomSpawnPoint(): Vector3 {
    const point = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
    return { ...point };
  }

  private calculateDistance(pos1: Vector3, pos2: Vector3): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    const dz = pos1.z - pos2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  public getActiveRooms(): number {
    return this.rooms.size;
  }
}
