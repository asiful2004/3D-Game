import { io, Socket } from "socket.io-client";
import * as THREE from "three";
import { 
  Player, 
  Bullet, 
  Vector3,
  ClientMessageType,
  ServerMessageType 
} from "@shared/types";
import { GAME_CONFIG, WEAPON_CONFIGS } from "@shared/constants";

export interface GameClientEvents {
  onPlayerJoined: (player: Player) => void;
  onPlayerLeft: (playerId: string) => void;
  onPlayerUpdate: (player: Player) => void;
  onBulletSpawn: (bullet: Bullet) => void;
  onBulletRemove: (bulletId: string) => void;
  onPlayerHit: (data: { targetId: string; shooterId: string; damage: number; isHeadshot: boolean }) => void;
  onPlayerKill: (data: { killerId: string; victimId: string; isHeadshot: boolean; weapon: string }) => void;
  onGameStateUpdate: (gameState: any) => void;
  onMatchEnd: (result: any) => void;
  onError: (error: string) => void;
}

export class GameClient {
  private socket: Socket | null = null;
  private isConnected = false;
  private events: Partial<GameClientEvents> = {};
  private localPlayer: Player | null = null;
  private players: Map<string, Player> = new Map();
  private bullets: Map<string, Bullet> = new Map();
  private inputBuffer: ClientMessageType[] = [];
  private lastInputTime = 0;
  private interpolationDelay = 100; // ms
  
  // Client-side prediction
  private predictedPosition = new THREE.Vector3();
  private predictedRotation = new THREE.Euler();
  private lastServerUpdate = 0;
  
  // Performance tracking
  private frameCount = 0;
  private lastFPSUpdate = Date.now();
  private currentFPS = 0;

  constructor() {
    this.setupInputHandling();
  }

  // Connection management
  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.socket = io({
        path: "/socket.io/",
        transports: ["websocket", "polling"],
        timeout: 10000,
      });

      this.socket.on("connect", () => {
        console.log("GameClient: Connected to server");
        this.isConnected = true;
        
        // Authenticate
        this.socket!.emit("authenticate", { token });
      });

      this.socket.on("authenticated", (data) => {
        console.log("GameClient: Authenticated as", data.user.username);
        this.setupEventHandlers();
        resolve();
      });

      this.socket.on("auth_error", (error) => {
        console.error("GameClient: Authentication failed", error);
        reject(new Error(error.message || "Authentication failed"));
      });

      this.socket.on("connect_error", (error) => {
        console.error("GameClient: Connection failed", error);
        reject(error);
      });

      this.socket.on("disconnect", () => {
        console.log("GameClient: Disconnected from server");
        this.isConnected = false;
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnected = false;
    this.localPlayer = null;
    this.players.clear();
    this.bullets.clear();
  }

  // Event handling
  on<K extends keyof GameClientEvents>(event: K, handler: GameClientEvents[K]): void {
    this.events[event] = handler;
  }

  private setupEventHandlers(): void {
    if (!this.socket) return;

    this.socket.on("game_state", (data) => {
      this.handleGameState(data);
    });

    this.socket.on("player_joined", (data) => {
      const player = data.player;
      this.players.set(player.id, player);
      this.events.onPlayerJoined?.(player);
    });

    this.socket.on("player_left", (data) => {
      this.players.delete(data.playerId);
      this.events.onPlayerLeft?.(data.playerId);
    });

    this.socket.on("player_hit", (data) => {
      // Update player health
      const player = this.players.get(data.targetId);
      if (player) {
        player.health = data.newHealth;
        this.players.set(data.targetId, player);
      }
      this.events.onPlayerHit?.(data);
    });

    this.socket.on("player_kill", (data) => {
      // Update scores
      const killer = this.players.get(data.killerId);
      const victim = this.players.get(data.victimId);
      
      if (killer) {
        killer.kills = data.killerScore;
        this.players.set(data.killerId, killer);
      }
      
      if (victim) {
        victim.deaths++;
        this.players.set(data.victimId, victim);
      }
      
      this.events.onPlayerKill?.(data);
    });

    this.socket.on("bullet_spawn", (data) => {
      const bullet = data.bullet;
      this.bullets.set(bullet.id, bullet);
      this.events.onBulletSpawn?.(bullet);
    });

    this.socket.on("bullet_remove", (data) => {
      this.bullets.delete(data.bulletId);
      this.events.onBulletRemove?.(data.bulletId);
    });

    this.socket.on("server_reconciliation", (data) => {
      this.handleServerReconciliation(data);
    });

    this.socket.on("match_end", (data) => {
      this.events.onMatchEnd?.(data.result);
    });

    this.socket.on("error", (data) => {
      this.events.onError?.(data.message || "Unknown error");
    });
  }

  // Game state management
  private handleGameState(data: any): void {
    // Update players
    for (const [playerId, playerData] of Object.entries(data.players || {})) {
      const player = playerData as Player;
      this.players.set(playerId, player);
      
      // Set local player reference
      if (player.username === this.getUsername() && !player.isBot) {
        this.localPlayer = player;
      }
    }

    // Update bullets
    this.bullets.clear();
    for (const [bulletId, bulletData] of Object.entries(data.bullets || {})) {
      this.bullets.set(bulletId, bulletData as Bullet);
    }

    this.lastServerUpdate = Date.now();
    this.events.onGameStateUpdate?.(data);
  }

  private handleServerReconciliation(data: any): void {
    if (this.localPlayer && data.playerId === this.localPlayer.id) {
      // Server correction - update our position
      this.localPlayer.position = data.authoritative_position;
      this.localPlayer.rotation = data.authoritative_rotation;
      
      // Clear input buffer up to the reconciliation timestamp
      this.inputBuffer = this.inputBuffer.filter(
        input => input.timestamp > data.timestamp
      );
      
      console.log("GameClient: Server reconciliation applied");
    }
  }

  // Input handling
  private setupInputHandling(): void {
    // Keyboard event handlers
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));
    
    // Mouse event handlers
    document.addEventListener('mousedown', this.handleMouseDown.bind(this));
    document.addEventListener('mouseup', this.handleMouseUp.bind(this));
    document.addEventListener('mousemove', this.handleMouseMove.bind(this));
  }

  private handleKeyDown(event: KeyboardEvent): void {
    // Prevent handling if input is focused
    if (document.activeElement?.tagName === 'INPUT' || 
        document.activeElement?.tagName === 'TEXTAREA') {
      return;
    }

    console.log('GameClient: Key down:', event.code);
    
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.sendMovementInput('forward', true);
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.sendMovementInput('backward', true);
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.sendMovementInput('left', true);
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.sendMovementInput('right', true);
        break;
      case 'Space':
        event.preventDefault();
        this.sendAction('jump');
        break;
      case 'KeyR':
        this.sendAction('reload');
        break;
      case 'ShiftLeft':
        this.sendMovementInput('sprint', true);
        break;
      case 'Escape':
        this.sendAction('menu');
        break;
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    console.log('GameClient: Key up:', event.code);
    
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.sendMovementInput('forward', false);
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.sendMovementInput('backward', false);
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.sendMovementInput('left', false);
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.sendMovementInput('right', false);
        break;
      case 'ShiftLeft':
        this.sendMovementInput('sprint', false);
        break;
    }
  }

  private handleMouseDown(event: MouseEvent): void {
    if (!document.pointerLockElement) return;
    
    event.preventDefault();
    
    switch (event.button) {
      case 0: // Left mouse button
        this.sendAction('fire', true);
        break;
      case 2: // Right mouse button
        this.sendAction('ads', true);
        break;
    }
  }

  private handleMouseUp(event: MouseEvent): void {
    if (!document.pointerLockElement) return;
    
    event.preventDefault();
    
    switch (event.button) {
      case 0: // Left mouse button
        this.sendAction('fire', false);
        break;
      case 2: // Right mouse button
        this.sendAction('ads', false);
        break;
    }
  }

  private handleMouseMove(event: MouseEvent): void {
    if (!document.pointerLockElement || !this.localPlayer) return;
    
    const sensitivity = 0.002;
    const deltaX = event.movementX * sensitivity;
    const deltaY = event.movementY * sensitivity;
    
    this.sendLookInput(deltaX, deltaY);
  }

  // Network message sending
  joinGame(username: string): void {
    this.sendMessage({
      type: 'join_game',
      data: { username },
      timestamp: Date.now(),
    });
  }

  leaveGame(): void {
    this.sendMessage({
      type: 'leave_game',
      data: {},
      timestamp: Date.now(),
    });
  }

  private sendMovementInput(direction: string, pressed: boolean): void {
    if (!this.localPlayer) return;
    
    // Client-side prediction
    this.updatePredictedMovement(direction, pressed);
    
    const message: ClientMessageType = {
      type: 'player_move',
      data: {
        position: this.localPlayer.position,
        rotation: this.localPlayer.rotation,
        velocity: { x: 0, y: 0, z: 0 }, // Calculate based on input
      },
      timestamp: Date.now(),
    };
    
    this.sendMessage(message);
  }

  private sendLookInput(deltaX: number, deltaY: number): void {
    if (!this.localPlayer) return;
    
    // Update local rotation immediately for responsiveness
    this.localPlayer.rotation.y -= deltaX;
    this.localPlayer.rotation.x -= deltaY;
    
    // Clamp vertical rotation
    this.localPlayer.rotation.x = Math.max(
      -Math.PI / 2, 
      Math.min(Math.PI / 2, this.localPlayer.rotation.x)
    );
    
    // Throttle network updates
    const now = Date.now();
    if (now - this.lastInputTime > 16) { // ~60 FPS
      const message: ClientMessageType = {
        type: 'player_move',
        data: {
          position: this.localPlayer.position,
          rotation: this.localPlayer.rotation,
          velocity: { x: 0, y: 0, z: 0 },
        },
        timestamp: now,
      };
      
      this.sendMessage(message);
      this.lastInputTime = now;
    }
  }

  private sendAction(action: string, pressed?: boolean): void {
    if (!this.localPlayer) return;
    
    switch (action) {
      case 'fire':
        if (pressed && this.localPlayer.ammo > 0) {
          // Calculate shoot direction
          const direction = {
            x: Math.sin(this.localPlayer.rotation.y) * Math.cos(this.localPlayer.rotation.x),
            y: Math.sin(this.localPlayer.rotation.x),
            z: Math.cos(this.localPlayer.rotation.y) * Math.cos(this.localPlayer.rotation.x),
          };
          
          this.sendMessage({
            type: 'player_shoot',
            data: {
              position: this.localPlayer.position,
              direction,
              weaponType: 'rifle',
            },
            timestamp: Date.now(),
          });
        }
        break;
        
      case 'reload':
        this.sendMessage({
          type: 'player_reload',
          data: { weaponType: 'rifle' },
          timestamp: Date.now(),
        });
        break;
        
      case 'jump':
        // Handle jump logic
        break;
        
      case 'ads':
        // Handle aim down sights
        break;
        
      case 'menu':
        // Handle menu toggle
        break;
    }
  }

  private sendMessage(message: ClientMessageType): void {
    if (!this.socket || !this.isConnected) return;
    
    // Add to input buffer for reconciliation
    this.inputBuffer.push(message);
    
    // Keep buffer size manageable
    if (this.inputBuffer.length > 60) { // 1 second at 60 FPS
      this.inputBuffer.shift();
    }
    
    this.socket.emit('game_message', message);
  }

  // Client-side prediction
  private updatePredictedMovement(direction: string, pressed: boolean): void {
    if (!this.localPlayer) return;
    
    // Simple movement prediction
    const moveSpeed = GAME_CONFIG.MOVEMENT_SPEED;
    const deltaTime = 1/60; // Assume 60 FPS
    
    if (pressed) {
      switch (direction) {
        case 'forward':
          this.localPlayer.position.z -= moveSpeed * deltaTime;
          break;
        case 'backward':
          this.localPlayer.position.z += moveSpeed * deltaTime;
          break;
        case 'left':
          this.localPlayer.position.x -= moveSpeed * deltaTime;
          break;
        case 'right':
          this.localPlayer.position.x += moveSpeed * deltaTime;
          break;
      }
    }
  }

  // Interpolation for smooth movement
  interpolatePlayerPositions(deltaTime: number): void {
    const now = Date.now();
    const renderTime = now - this.interpolationDelay;
    
    for (const [playerId, player] of this.players) {
      if (player === this.localPlayer) continue; // Don't interpolate local player
      
      // Simple linear interpolation
      // In a full implementation, you'd use a more sophisticated approach
      // with buffered positions and timestamps
    }
  }

  // Update loop
  update(deltaTime: number): void {
    this.interpolatePlayerPositions(deltaTime);
    this.updateFPS();
    
    // Update bullets client-side for immediate feedback
    for (const [bulletId, bullet] of this.bullets) {
      bullet.position.x += bullet.direction.x * bullet.speed * deltaTime;
      bullet.position.y += bullet.direction.y * bullet.speed * deltaTime;
      bullet.position.z += bullet.direction.z * bullet.speed * deltaTime;
    }
  }

  private updateFPS(): void {
    this.frameCount++;
    const now = Date.now();
    
    if (now - this.lastFPSUpdate >= 1000) {
      this.currentFPS = this.frameCount;
      this.frameCount = 0;
      this.lastFPSUpdate = now;
    }
  }

  // Getters
  getLocalPlayer(): Player | null {
    return this.localPlayer;
  }

  getPlayers(): Map<string, Player> {
    return this.players;
  }

  getBullets(): Map<string, Bullet> {
    return this.bullets;
  }

  isGameConnected(): boolean {
    return this.isConnected;
  }

  getFPS(): number {
    return this.currentFPS;
  }

  private getUsername(): string {
    // This should be set from authentication
    return ""; // Will be set when authenticated
  }

  // Mobile touch controls support
  handleTouchInput(type: string, data: any): void {
    switch (type) {
      case 'move':
        if (this.localPlayer) {
          // Convert touch joystick to movement
          const speed = GAME_CONFIG.MOVEMENT_SPEED;
          this.localPlayer.position.x += data.x * speed * 0.016; // ~60 FPS
          this.localPlayer.position.z += data.y * speed * 0.016;
          
          this.sendMovementInput('touch_move', true);
        }
        break;
        
      case 'look':
        this.sendLookInput(data.deltaX, data.deltaY);
        break;
        
      case 'fire':
        this.sendAction('fire', data.pressed);
        break;
        
      case 'reload':
        this.sendAction('reload');
        break;
    }
  }
}

// Singleton instance
export const gameClient = new GameClient();
