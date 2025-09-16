import { GAME_CONFIG } from "@shared/constants";

interface RoomInfo {
  id: string;
  playerCount: number;
  maxPlayers: number;
  isActive: boolean;
  createdAt: number;
}

export class Matchmaking {
  private rooms: Map<string, RoomInfo> = new Map();
  private roomCounter = 0;

  findOrCreateRoom(): string {
    // First, try to find an existing room with space
    for (const [roomId, room] of this.rooms) {
      if (room.playerCount < room.maxPlayers && room.isActive) {
        room.playerCount++;
        return roomId;
      }
    }

    // Create a new room if no suitable room found
    return this.createRoom();
  }

  private createRoom(): string {
    this.roomCounter++;
    const roomId = `room_${this.roomCounter}`;
    
    const room: RoomInfo = {
      id: roomId,
      playerCount: 1, // One player will join immediately
      maxPlayers: GAME_CONFIG.MAX_PLAYERS,
      isActive: true,
      createdAt: Date.now(),
    };

    this.rooms.set(roomId, room);
    console.log(`Created new room: ${roomId}`);
    
    return roomId;
  }

  playerLeft(roomId: string) {
    const room = this.rooms.get(roomId);
    if (room) {
      room.playerCount = Math.max(0, room.playerCount - 1);
      
      // Mark room as inactive if empty for too long
      if (room.playerCount === 0) {
        setTimeout(() => {
          if (room.playerCount === 0) {
            this.removeRoom(roomId);
          }
        }, 30000); // 30 seconds grace period
      }
    }
  }

  removeRoom(roomId: string) {
    this.rooms.delete(roomId);
    console.log(`Removed room: ${roomId}`);
  }

  getRoomInfo(roomId: string): RoomInfo | undefined {
    return this.rooms.get(roomId);
  }

  getAllRooms(): RoomInfo[] {
    return Array.from(this.rooms.values());
  }

  getActiveRoomCount(): number {
    return Array.from(this.rooms.values()).filter(room => room.isActive).length;
  }

  getTotalPlayerCount(): number {
    return Array.from(this.rooms.values()).reduce((total, room) => total + room.playerCount, 0);
  }

  // Simple skill-based matchmaking (future enhancement)
  findRoomBySkill(playerSkill: number): string | null {
    // For now, just return any available room
    // In the future, implement MMR-based matching
    for (const [roomId, room] of this.rooms) {
      if (room.playerCount < room.maxPlayers && room.isActive) {
        return roomId;
      }
    }
    return null;
  }

  // Cleanup old inactive rooms
  cleanup() {
    const now = Date.now();
    const roomsToDelete: string[] = [];

    for (const [roomId, room] of this.rooms) {
      // Remove rooms that have been empty for more than 5 minutes
      if (room.playerCount === 0 && now - room.createdAt > 5 * 60 * 1000) {
        roomsToDelete.push(roomId);
      }
    }

    roomsToDelete.forEach(roomId => this.removeRoom(roomId));
  }
}
