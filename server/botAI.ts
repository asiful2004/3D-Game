import { Player, Vector3, BotConfig, Bullet } from "@shared/types";
import { BOT_CONFIGS, GAME_CONFIG, WEAPON_CONFIGS } from "@shared/constants";

interface GameRoom {
  id: string;
  players: Map<string, Player>;
  bullets: Map<string, Bullet>;
  bots: Map<string, BotAI>;
}

interface BotState {
  state: 'idle' | 'seeking' | 'engaging' | 'retreating' | 'reloading';
  target?: Player;
  lastShot: number;
  lastReload: number;
  pathfindingTarget?: Vector3;
  stuckTimer: number;
  lastPosition: Vector3;
}

export class BotAI {
  private botId: string;
  private player: Player;
  private config: BotConfig;
  private state: BotState;
  private lastUpdate: number;

  constructor(botId: string, player: Player, difficulty: keyof typeof BOT_CONFIGS = 'medium') {
    this.botId = botId;
    this.player = player;
    this.config = BOT_CONFIGS[difficulty];
    this.lastUpdate = Date.now();
    
    this.state = {
      state: 'idle',
      lastShot: 0,
      lastReload: 0,
      stuckTimer: 0,
      lastPosition: { ...player.position },
    };
  }

  update(deltaTime: number, allPlayers: Player[], room: GameRoom) {
    const now = Date.now();
    this.lastUpdate = now;

    // Update player reference
    this.player = room.players.get(this.botId) || this.player;

    // Basic state machine
    switch (this.state.state) {
      case 'idle':
        this.handleIdleState(allPlayers, deltaTime);
        break;
      case 'seeking':
        this.handleSeekingState(allPlayers, deltaTime);
        break;
      case 'engaging':
        this.handleEngagingState(allPlayers, deltaTime, room);
        break;
      case 'retreating':
        this.handleRetreatingState(allPlayers, deltaTime);
        break;
      case 'reloading':
        this.handleReloadingState(allPlayers, deltaTime, room);
        break;
    }

    // Check if stuck and need to move randomly
    this.checkIfStuck(deltaTime);

    // Update position based on movement
    this.updateMovement(deltaTime);
  }

  private handleIdleState(allPlayers: Player[], deltaTime: number) {
    // Look for nearby enemies
    const enemies = allPlayers.filter(p => p.id !== this.botId && !p.isBot && p.health > 0);
    const nearestEnemy = this.findNearestPlayer(enemies);

    if (nearestEnemy && this.getDistanceToPlayer(nearestEnemy) < 20) {
      this.state.target = nearestEnemy;
      this.state.state = 'seeking';
    } else {
      // Random movement when idle
      this.moveRandomly(deltaTime);
    }
  }

  private handleSeekingState(allPlayers: Player[], deltaTime: number) {
    if (!this.state.target || this.state.target.health <= 0) {
      this.state.state = 'idle';
      this.state.target = undefined;
      return;
    }

    const distanceToTarget = this.getDistanceToPlayer(this.state.target);
    
    if (distanceToTarget < 15 && this.hasLineOfSight(this.state.target)) {
      this.state.state = 'engaging';
    } else if (distanceToTarget > 30) {
      this.state.state = 'idle';
      this.state.target = undefined;
    } else {
      // Move towards target
      this.moveTowardsPlayer(this.state.target, deltaTime);
    }
  }

  private handleEngagingState(allPlayers: Player[], deltaTime: number, room: GameRoom) {
    if (!this.state.target || this.state.target.health <= 0) {
      this.state.state = 'idle';
      this.state.target = undefined;
      return;
    }

    const distanceToTarget = this.getDistanceToPlayer(this.state.target);
    
    if (distanceToTarget > 20 || !this.hasLineOfSight(this.state.target)) {
      this.state.state = 'seeking';
      return;
    }

    // Check if need to reload
    if (this.player.ammo <= 0) {
      this.state.state = 'reloading';
      this.state.lastReload = Date.now();
      return;
    }

    // Aim and shoot at target
    this.aimAtPlayer(this.state.target);
    this.tryShoot(room);

    // Strafe around target
    this.strafeAroundTarget(this.state.target, deltaTime);

    // Retreat if low health
    if (this.player.health < 30) {
      this.state.state = 'retreating';
    }
  }

  private handleRetreatingState(allPlayers: Player[], deltaTime: number) {
    // Move away from enemies
    const enemies = allPlayers.filter(p => p.id !== this.botId && !p.isBot && p.health > 0);
    if (enemies.length > 0) {
      const nearestEnemy = this.findNearestPlayer(enemies);
      if (nearestEnemy) {
        this.moveAwayFromPlayer(nearestEnemy, deltaTime);
      }
    }

    // Return to seeking if health is better
    if (this.player.health > 70) {
      this.state.state = 'idle';
    }
  }

  private handleReloadingState(allPlayers: Player[], deltaTime: number, room: GameRoom) {
    const now = Date.now();
    const reloadTime = WEAPON_CONFIGS.rifle.reloadTime;

    if (now - this.state.lastReload > reloadTime) {
      this.player.ammo = WEAPON_CONFIGS.rifle.maxAmmo;
      this.state.state = 'idle';
    } else {
      // Move around while reloading
      this.moveRandomly(deltaTime);
    }
  }

  private findNearestPlayer(players: Player[]): Player | null {
    if (players.length === 0) return null;

    let nearest = players[0];
    let minDistance = this.getDistanceToPlayer(nearest);

    for (const player of players) {
      const distance = this.getDistanceToPlayer(player);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = player;
      }
    }

    return nearest;
  }

  private getDistanceToPlayer(target: Player): number {
    const dx = this.player.position.x - target.position.x;
    const dy = this.player.position.y - target.position.y;
    const dz = this.player.position.z - target.position.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  private hasLineOfSight(target: Player): boolean {
    // Simplified line of sight - in a real implementation, you'd check for obstacles
    const distance = this.getDistanceToPlayer(target);
    return distance < 25; // Assume clear line of sight within 25 units
  }

  private moveTowardsPlayer(target: Player, deltaTime: number) {
    const direction = this.getDirectionToPlayer(target);
    this.moveInDirection(direction, deltaTime);
  }

  private moveAwayFromPlayer(target: Player, deltaTime: number) {
    const direction = this.getDirectionToPlayer(target);
    direction.x = -direction.x;
    direction.z = -direction.z;
    this.moveInDirection(direction, deltaTime);
  }

  private moveRandomly(deltaTime: number) {
    const angle = Math.random() * Math.PI * 2;
    const direction = {
      x: Math.cos(angle),
      y: 0,
      z: Math.sin(angle),
    };
    this.moveInDirection(direction, deltaTime, 0.5);
  }

  private strafeAroundTarget(target: Player, deltaTime: number) {
    const directionToTarget = this.getDirectionToPlayer(target);
    
    // Perpendicular movement (strafing)
    const strafeDirection = {
      x: -directionToTarget.z,
      y: 0,
      z: directionToTarget.x,
    };

    // Add some randomness to strafe direction
    if (Math.random() > 0.5) {
      strafeDirection.x = -strafeDirection.x;
      strafeDirection.z = -strafeDirection.z;
    }

    this.moveInDirection(strafeDirection, deltaTime, 0.3);
  }

  private getDirectionToPlayer(target: Player): Vector3 {
    const dx = target.position.x - this.player.position.x;
    const dz = target.position.z - this.player.position.z;
    const length = Math.sqrt(dx * dx + dz * dz);
    
    if (length === 0) return { x: 0, y: 0, z: 0 };
    
    return {
      x: dx / length,
      y: 0,
      z: dz / length,
    };
  }

  private moveInDirection(direction: Vector3, deltaTime: number, speedMultiplier: number = 1) {
    const speed = GAME_CONFIG.MOVEMENT_SPEED * this.config.movementSpeed * speedMultiplier;
    
    this.player.position.x += direction.x * speed * deltaTime;
    this.player.position.z += direction.z * speed * deltaTime;

    // Keep within arena bounds
    const halfArena = GAME_CONFIG.ARENA_SIZE.x / 2;
    this.player.position.x = Math.max(-halfArena, Math.min(halfArena, this.player.position.x));
    this.player.position.z = Math.max(-halfArena, Math.min(halfArena, this.player.position.z));

    // Update rotation to face movement direction
    if (direction.x !== 0 || direction.z !== 0) {
      this.player.rotation.y = Math.atan2(direction.x, direction.z);
    }
  }

  private aimAtPlayer(target: Player) {
    const direction = this.getDirectionToPlayer(target);
    
    // Add aim inaccuracy based on difficulty
    const inaccuracy = (1 - this.config.aimAccuracy) * 0.2;
    direction.x += (Math.random() - 0.5) * inaccuracy;
    direction.z += (Math.random() - 0.5) * inaccuracy;

    // Update rotation
    this.player.rotation.y = Math.atan2(direction.x, direction.z);
    
    // Simple pitch calculation for headshots
    const distance = this.getDistanceToPlayer(target);
    const heightDiff = target.position.y - this.player.position.y;
    this.player.rotation.x = Math.atan2(heightDiff, distance);
  }

  private tryShoot(room: GameRoom) {
    const now = Date.now();
    const fireRate = WEAPON_CONFIGS.rifle.fireRate;
    const timeBetweenShots = 60000 / fireRate; // Convert RPM to ms between shots

    // Apply reaction time delay
    if (now - this.state.lastShot < Math.max(timeBetweenShots, this.config.reactionTime)) {
      return;
    }

    if (this.player.ammo <= 0) return;

    // Create bullet
    const direction = {
      x: Math.sin(this.player.rotation.y) * Math.cos(this.player.rotation.x),
      y: Math.sin(this.player.rotation.x),
      z: Math.cos(this.player.rotation.y) * Math.cos(this.player.rotation.x),
    };

    const bullet = {
      id: `${this.botId}_${now}`,
      playerId: this.botId,
      position: { ...this.player.position },
      direction,
      speed: 100,
      damage: WEAPON_CONFIGS.rifle.damage,
      timestamp: now,
    };

    // Add bullet to room
    room.bullets.set(bullet.id, bullet);

    // Consume ammo
    this.player.ammo--;
    this.state.lastShot = now;

    // Simulate bullet spawn event (would be handled by game server in real implementation)
    console.log(`Bot ${this.botId} fired bullet ${bullet.id}`);
  }

  private checkIfStuck(deltaTime: number) {
    const distance = Math.sqrt(
      Math.pow(this.player.position.x - this.state.lastPosition.x, 2) +
      Math.pow(this.player.position.z - this.state.lastPosition.z, 2)
    );

    if (distance < 0.1) {
      this.state.stuckTimer += deltaTime;
      if (this.state.stuckTimer > 2) { // Stuck for 2 seconds
        // Random jump or movement to get unstuck
        this.moveRandomly(deltaTime);
        this.state.stuckTimer = 0;
      }
    } else {
      this.state.stuckTimer = 0;
      this.state.lastPosition = { ...this.player.position };
    }
  }

  private updateMovement(deltaTime: number) {
    // Apply gravity
    if (this.player.position.y > 2) {
      this.player.position.y += GAME_CONFIG.GRAVITY * deltaTime;
      if (this.player.position.y < 2) {
        this.player.position.y = 2; // Ground level
      }
    }

    // Update last seen timestamp
    this.player.lastSeen = Date.now();
  }

  public getPlayer(): Player {
    return this.player;
  }

  public getBotState(): string {
    return this.state.state;
  }
}
