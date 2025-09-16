import * as THREE from "three";
import { Vector3, Player, Bullet } from "@shared/types";
import { GAME_CONFIG } from "@shared/constants";

export interface AABB {
  min: Vector3;
  max: Vector3;
}

export interface CollisionResult {
  hasCollision: boolean;
  normal?: Vector3;
  penetration?: number;
  point?: Vector3;
}

export interface RaycastResult {
  hit: boolean;
  distance: number;
  point?: Vector3;
  normal?: Vector3;
  object?: any;
}

export class PhysicsWorld {
  private gravity = new THREE.Vector3(0, GAME_CONFIG.GRAVITY, 0);
  private staticObjects: AABB[] = [];
  private dynamicObjects: Map<string, AABB> = new Map();

  constructor() {
    this.setupArenaColliders();
  }

  private setupArenaColliders(): void {
    const arenaSize = GAME_CONFIG.ARENA_SIZE;
    
    // Arena walls
    this.staticObjects.push(
      // North wall
      {
        min: { x: -arenaSize.x/2, y: 0, z: -arenaSize.z/2 - 1 },
        max: { x: arenaSize.x/2, y: 10, z: -arenaSize.z/2 }
      },
      // South wall
      {
        min: { x: -arenaSize.x/2, y: 0, z: arenaSize.z/2 },
        max: { x: arenaSize.x/2, y: 10, z: arenaSize.z/2 + 1 }
      },
      // East wall
      {
        min: { x: arenaSize.x/2, y: 0, z: -arenaSize.z/2 },
        max: { x: arenaSize.x/2 + 1, y: 10, z: arenaSize.z/2 }
      },
      // West wall
      {
        min: { x: -arenaSize.x/2 - 1, y: 0, z: -arenaSize.z/2 },
        max: { x: -arenaSize.x/2, y: 10, z: arenaSize.z/2 }
      },
      // Central platform
      {
        min: { x: -4, y: 0, z: -4 },
        max: { x: 4, y: 2, z: 4 }
      },
      // Corner covers
      {
        min: { x: -17, y: 0, z: -17 },
        max: { x: -13, y: 4, z: -13 }
      },
      {
        min: { x: 13, y: 0, z: -17 },
        max: { x: 17, y: 4, z: -13 }
      },
      {
        min: { x: -17, y: 0, z: 13 },
        max: { x: -13, y: 4, z: 17 }
      },
      {
        min: { x: 13, y: 0, z: 13 },
        max: { x: 17, y: 4, z: 17 }
      }
    );
  }

  // AABB collision detection
  checkAABBCollision(a: AABB, b: AABB): CollisionResult {
    const hasCollision = (
      a.min.x <= b.max.x && a.max.x >= b.min.x &&
      a.min.y <= b.max.y && a.max.y >= b.min.y &&
      a.min.z <= b.max.z && a.max.z >= b.min.z
    );

    if (!hasCollision) {
      return { hasCollision: false };
    }

    // Calculate penetration depth and normal
    const overlapX = Math.min(a.max.x - b.min.x, b.max.x - a.min.x);
    const overlapY = Math.min(a.max.y - b.min.y, b.max.y - a.min.y);
    const overlapZ = Math.min(a.max.z - b.min.z, b.max.z - a.min.z);

    let normal: Vector3;
    let penetration: number;

    // Find the axis with minimum overlap (separation axis)
    if (overlapX < overlapY && overlapX < overlapZ) {
      penetration = overlapX;
      normal = { x: a.min.x < b.min.x ? -1 : 1, y: 0, z: 0 };
    } else if (overlapY < overlapZ) {
      penetration = overlapY;
      normal = { x: 0, y: a.min.y < b.min.y ? -1 : 1, z: 0 };
    } else {
      penetration = overlapZ;
      normal = { x: 0, y: 0, z: a.min.z < b.min.z ? -1 : 1 };
    }

    return {
      hasCollision: true,
      normal,
      penetration,
      point: {
        x: (a.min.x + a.max.x) / 2,
        y: (a.min.y + a.max.y) / 2,
        z: (a.min.z + a.max.z) / 2
      }
    };
  }

  // Player collision detection and response
  updatePlayerPhysics(player: Player, velocity: Vector3, deltaTime: number): Vector3 {
    const playerAABB = this.getPlayerAABB(player);
    const newPosition = {
      x: player.position.x + velocity.x * deltaTime,
      y: player.position.y + velocity.y * deltaTime,
      z: player.position.z + velocity.z * deltaTime
    };

    // Check ground collision
    if (newPosition.y <= GAME_CONFIG.PLAYER_HEIGHT) {
      newPosition.y = GAME_CONFIG.PLAYER_HEIGHT;
      velocity.y = 0;
    }

    // Create AABB for new position
    const newAABB = {
      min: {
        x: newPosition.x - GAME_CONFIG.PLAYER_RADIUS,
        y: newPosition.y - GAME_CONFIG.PLAYER_HEIGHT,
        z: newPosition.z - GAME_CONFIG.PLAYER_RADIUS
      },
      max: {
        x: newPosition.x + GAME_CONFIG.PLAYER_RADIUS,
        y: newPosition.y,
        z: newPosition.z + GAME_CONFIG.PLAYER_RADIUS
      }
    };

    // Check collisions with static objects
    for (const staticObj of this.staticObjects) {
      const collision = this.checkAABBCollision(newAABB, staticObj);
      if (collision.hasCollision && collision.normal && collision.penetration) {
        // Resolve collision by moving player out
        newPosition.x -= collision.normal.x * collision.penetration;
        newPosition.y -= collision.normal.y * collision.penetration;
        newPosition.z -= collision.normal.z * collision.penetration;

        // Stop velocity in collision direction
        if (collision.normal.x !== 0) velocity.x = 0;
        if (collision.normal.y !== 0) velocity.y = 0;
        if (collision.normal.z !== 0) velocity.z = 0;
      }
    }

    // Arena bounds check
    const halfArena = GAME_CONFIG.ARENA_SIZE.x / 2 - GAME_CONFIG.PLAYER_RADIUS;
    newPosition.x = Math.max(-halfArena, Math.min(halfArena, newPosition.x));
    newPosition.z = Math.max(-halfArena, Math.min(halfArena, newPosition.z));

    return newPosition;
  }

  // Bullet physics and collision
  updateBulletPhysics(bullet: Bullet, deltaTime: number): { position: Vector3; hit: boolean; hitPoint?: Vector3 } {
    const newPosition = {
      x: bullet.position.x + bullet.direction.x * bullet.speed * deltaTime,
      y: bullet.position.y + bullet.direction.y * bullet.speed * deltaTime,
      z: bullet.position.z + bullet.direction.z * bullet.speed * deltaTime
    };

    // Check collision with static objects
    const rayResult = this.raycast(bullet.position, bullet.direction, bullet.speed * deltaTime);
    
    if (rayResult.hit) {
      return {
        position: rayResult.point || newPosition,
        hit: true,
        hitPoint: rayResult.point
      };
    }

    return {
      position: newPosition,
      hit: false
    };
  }

  // Raycast for hit detection
  raycast(origin: Vector3, direction: Vector3, maxDistance: number): RaycastResult {
    const ray = new THREE.Ray(
      new THREE.Vector3(origin.x, origin.y, origin.z),
      new THREE.Vector3(direction.x, direction.y, direction.z).normalize()
    );

    let closestHit: RaycastResult = { hit: false, distance: Infinity };

    // Check against all static objects
    for (const obj of this.staticObjects) {
      const box = new THREE.Box3(
        new THREE.Vector3(obj.min.x, obj.min.y, obj.min.z),
        new THREE.Vector3(obj.max.x, obj.max.y, obj.max.z)
      );

      const intersectionPoint = new THREE.Vector3();
      if (ray.intersectBox(box, intersectionPoint)) {
        const distance = origin.x * (intersectionPoint.x - origin.x) +
                        origin.y * (intersectionPoint.y - origin.y) +
                        origin.z * (intersectionPoint.z - origin.z);

        if (distance < closestHit.distance && distance <= maxDistance) {
          closestHit = {
            hit: true,
            distance,
            point: {
              x: intersectionPoint.x,
              y: intersectionPoint.y,
              z: intersectionPoint.z
            },
            object: obj
          };
        }
      }
    }

    return closestHit;
  }

  // Player hit detection
  checkPlayerHit(bulletPosition: Vector3, targetPlayer: Player, radius: number = 1): boolean {
    const distance = this.calculateDistance(bulletPosition, targetPlayer.position);
    return distance <= radius;
  }

  // Headshot detection
  isHeadshot(bulletPosition: Vector3, targetPlayer: Player): boolean {
    const headY = targetPlayer.position.y + GAME_CONFIG.PLAYER_HEIGHT * 0.8; // Head is top 20% of player
    return bulletPosition.y >= headY && bulletPosition.y <= targetPlayer.position.y + GAME_CONFIG.PLAYER_HEIGHT;
  }

  // Utility functions
  private getPlayerAABB(player: Player): AABB {
    return {
      min: {
        x: player.position.x - GAME_CONFIG.PLAYER_RADIUS,
        y: player.position.y - GAME_CONFIG.PLAYER_HEIGHT,
        z: player.position.z - GAME_CONFIG.PLAYER_RADIUS
      },
      max: {
        x: player.position.x + GAME_CONFIG.PLAYER_RADIUS,
        y: player.position.y,
        z: player.position.z + GAME_CONFIG.PLAYER_RADIUS
      }
    };
  }

  private calculateDistance(pos1: Vector3, pos2: Vector3): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    const dz = pos1.z - pos2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  // Add/remove dynamic objects
  addDynamicObject(id: string, aabb: AABB): void {
    this.dynamicObjects.set(id, aabb);
  }

  removeDynamicObject(id: string): void {
    this.dynamicObjects.delete(id);
  }

  // Line of sight check for AI
  hasLineOfSight(from: Vector3, to: Vector3): boolean {
    const direction = {
      x: to.x - from.x,
      y: to.y - from.y,
      z: to.z - from.z
    };
    
    const distance = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);
    
    // Normalize direction
    direction.x /= distance;
    direction.y /= distance;
    direction.z /= distance;

    const rayResult = this.raycast(from, direction, distance);
    return !rayResult.hit;
  }

  // Explosion physics (for future grenades/explosives)
  calculateExplosionForce(explosionCenter: Vector3, targetPosition: Vector3, explosionRadius: number, force: number): Vector3 {
    const distance = this.calculateDistance(explosionCenter, targetPosition);
    
    if (distance >= explosionRadius) {
      return { x: 0, y: 0, z: 0 };
    }

    const direction = {
      x: targetPosition.x - explosionCenter.x,
      y: targetPosition.y - explosionCenter.y,
      z: targetPosition.z - explosionCenter.z
    };

    // Normalize
    const length = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);
    if (length === 0) return { x: 0, y: 0, z: 0 };

    direction.x /= length;
    direction.y /= length;
    direction.z /= length;

    // Calculate force based on distance (closer = more force)
    const forceMagnitude = force * (1 - distance / explosionRadius);

    return {
      x: direction.x * forceMagnitude,
      y: direction.y * forceMagnitude,
      z: direction.z * forceMagnitude
    };
  }
}

// Object pool for bullets to reduce garbage collection
export class BulletPool {
  private pool: Bullet[] = [];
  private activeCount = 0;
  private maxSize = GAME_CONFIG.MAX_BULLETS;

  constructor() {
    // Pre-allocate bullet objects
    for (let i = 0; i < this.maxSize; i++) {
      this.pool.push({
        id: '',
        playerId: '',
        position: { x: 0, y: 0, z: 0 },
        direction: { x: 0, y: 0, z: 0 },
        speed: 0,
        damage: 0,
        timestamp: 0
      });
    }
  }

  getBullet(): Bullet | null {
    if (this.activeCount >= this.maxSize) {
      return null; // Pool exhausted
    }

    const bullet = this.pool[this.activeCount];
    this.activeCount++;
    return bullet;
  }

  returnBullet(bullet: Bullet): void {
    // Find bullet in active portion and swap with last active
    for (let i = 0; i < this.activeCount; i++) {
      if (this.pool[i] === bullet) {
        // Swap with last active bullet
        this.activeCount--;
        const temp = this.pool[i];
        this.pool[i] = this.pool[this.activeCount];
        this.pool[this.activeCount] = temp;
        break;
      }
    }
  }

  getActiveCount(): number {
    return this.activeCount;
  }
}

// Singleton instances
export const physicsWorld = new PhysicsWorld();
export const bulletPool = new BulletPool();
