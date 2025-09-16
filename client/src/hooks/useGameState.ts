import { useState, useEffect, useCallback, useRef } from "react";
import { useSocket } from "./useSocket";
import { useAuth } from "./useAuth";
import { 
  Player, 
  Bullet, 
  GameState as GameStateType,
  ServerMessageType,
  ClientMessageType 
} from "@shared/types";

interface KillFeedItem {
  killerId: string;
  killerName: string;
  victimId: string;
  victimName: string;
  isHeadshot: boolean;
  timestamp: number;
}

interface GameState {
  matchId?: string;
  startTime?: number;
  endTime?: number;
  status: 'waiting' | 'active' | 'ended';
  targetScore: number;
  timeLimit: number;
  maxPlayers: number;
}

export function useGameState() {
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();
  
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [bullets, setBullets] = useState<Record<string, Bullet>>({});
  const [killFeed, setKillFeed] = useState<KillFeedItem[]>([]);
  const [isInGame, setIsInGame] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);

  const localPlayer = localPlayerId ? players[localPlayerId] : null;

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    const handleGameState = (data: any) => {
      console.log("Game state update:", data);
      setPlayers(data.players || {});
      setBullets(data.bullets || {});
      setGameState(data.matchInfo);
    };

    const handlePlayerJoined = (data: any) => {
      console.log("Player joined:", data.player.username);
      setPlayers(prev => ({
        ...prev,
        [data.player.id]: data.player,
      }));
      
      // If this is us joining, set local player ID
      if (data.player.username === user?.username) {
        setLocalPlayerId(data.player.id);
        setIsInGame(true);
        setIsJoining(false);
      }
    };

    const handlePlayerLeft = (data: any) => {
      console.log("Player left:", data.playerId);
      setPlayers(prev => {
        const newPlayers = { ...prev };
        delete newPlayers[data.playerId];
        return newPlayers;
      });
      
      // If local player left, exit game
      if (data.playerId === localPlayerId) {
        setIsInGame(false);
        setLocalPlayerId(null);
      }
    };

    const handlePlayerHit = (data: any) => {
      console.log("Player hit:", data);
      setPlayers(prev => ({
        ...prev,
        [data.targetId]: {
          ...prev[data.targetId],
          health: data.newHealth,
        },
      }));
    };

    const handlePlayerKill = (data: any) => {
      console.log("Player kill:", data);
      
      // Update kill/death counts
      setPlayers(prev => ({
        ...prev,
        [data.killerId]: {
          ...prev[data.killerId],
          kills: data.killerScore,
        },
        [data.victimId]: {
          ...prev[data.victimId],
          deaths: prev[data.victimId].deaths + 1,
        },
      }));

      // Add to kill feed
      const killer = players[data.killerId];
      const victim = players[data.victimId];
      
      if (killer && victim) {
        setKillFeed(prev => [
          ...prev,
          {
            killerId: data.killerId,
            killerName: killer.username,
            victimId: data.victimId,
            victimName: victim.username,
            isHeadshot: data.isHeadshot,
            timestamp: Date.now(),
          },
        ].slice(-10)); // Keep last 10 kills
      }
    };

    const handleBulletSpawn = (data: any) => {
      setBullets(prev => ({
        ...prev,
        [data.bullet.id]: data.bullet,
      }));
    };

    const handleBulletRemove = (data: any) => {
      setBullets(prev => {
        const newBullets = { ...prev };
        delete newBullets[data.bulletId];
        return newBullets;
      });
    };

    const handleMatchEnd = (data: any) => {
      console.log("Match ended:", data.result);
      setGameState(prev => prev ? { ...prev, status: 'ended' } : null);
      
      // Could show match results here
      setTimeout(() => {
        setIsInGame(false);
        setLocalPlayerId(null);
        setGameState(null);
        setPlayers({});
        setBullets({});
        setKillFeed([]);
      }, 10000); // 10 seconds to view results
    };

    const handleRoomFull = (data: any) => {
      console.log("Room full:", data.message);
      setIsJoining(false);
    };

    const handleError = (data: any) => {
      console.error("Game error:", data.message);
      setIsJoining(false);
    };

    const handleServerReconciliation = (data: any) => {
      // Handle server authoritative position correction
      if (data.playerId === localPlayerId) {
        setPlayers(prev => ({
          ...prev,
          [data.playerId]: {
            ...prev[data.playerId],
            position: data.authoritative_position,
            rotation: data.authoritative_rotation,
          },
        }));
      }
    };

    // Register event listeners
    socket.on("game_state", handleGameState);
    socket.on("player_joined", handlePlayerJoined);
    socket.on("player_left", handlePlayerLeft);
    socket.on("player_hit", handlePlayerHit);
    socket.on("player_kill", handlePlayerKill);
    socket.on("bullet_spawn", handleBulletSpawn);
    socket.on("bullet_remove", handleBulletRemove);
    socket.on("match_end", handleMatchEnd);
    socket.on("room_full", handleRoomFull);
    socket.on("error", handleError);
    socket.on("server_reconciliation", handleServerReconciliation);

    // Cleanup
    return () => {
      socket.off("game_state", handleGameState);
      socket.off("player_joined", handlePlayerJoined);
      socket.off("player_left", handlePlayerLeft);
      socket.off("player_hit", handlePlayerHit);
      socket.off("player_kill", handlePlayerKill);
      socket.off("bullet_spawn", handleBulletSpawn);
      socket.off("bullet_remove", handleBulletRemove);
      socket.off("match_end", handleMatchEnd);
      socket.off("room_full", handleRoomFull);
      socket.off("error", handleError);
      socket.off("server_reconciliation", handleServerReconciliation);
    };
  }, [socket, localPlayerId, players, user]);

  // Game actions
  const joinGame = useCallback(async () => {
    if (!socket || !user || isJoining) return;
    
    setIsJoining(true);
    
    const message: ClientMessageType = {
      type: 'join_game',
      data: { username: user.username },
      timestamp: Date.now(),
    };
    
    socket.emit('game_message', message);
  }, [socket, user, isJoining]);

  const leaveGame = useCallback(() => {
    if (!socket || !isInGame) return;
    
    const message: ClientMessageType = {
      type: 'leave_game',
      data: {},
      timestamp: Date.now(),
    };
    
    socket.emit('game_message', message);
    
    // Reset local state
    setIsInGame(false);
    setLocalPlayerId(null);
    setGameState(null);
    setPlayers({});
    setBullets({});
    setKillFeed([]);
  }, [socket, isInGame]);

  const sendPlayerMove = useCallback((moveData: any) => {
    if (!socket || !isInGame) return;
    
    const message: ClientMessageType = {
      type: 'player_move',
      data: moveData,
      timestamp: Date.now(),
    };
    
    socket.emit('game_message', message);
  }, [socket, isInGame]);

  const sendPlayerShoot = useCallback((shootData: any) => {
    if (!socket || !isInGame) return;
    
    const message: ClientMessageType = {
      type: 'player_shoot',
      data: shootData,
      timestamp: Date.now(),
    };
    
    socket.emit('game_message', message);
  }, [socket, isInGame]);

  const sendPlayerReload = useCallback((reloadData: any) => {
    if (!socket || !isInGame) return;
    
    const message: ClientMessageType = {
      type: 'player_reload',
      data: reloadData,
      timestamp: Date.now(),
    };
    
    socket.emit('game_message', message);
  }, [socket, isInGame]);

  // Mobile action handler
  const sendPlayerAction = useCallback((action: any) => {
    // Handle mobile-specific actions
    switch (action.type) {
      case 'move':
        // Convert joystick input to movement
        if (localPlayer) {
          const newPosition = {
            x: localPlayer.position.x + action.x * 0.1,
            y: localPlayer.position.y,
            z: localPlayer.position.z + action.y * 0.1,
          };
          sendPlayerMove({
            position: newPosition,
            rotation: localPlayer.rotation,
            velocity: { x: action.x * 5, y: 0, z: action.y * 5 },
          });
        }
        break;
      case 'look':
        // Handle look input from touch
        if (localPlayer) {
          const newRotation = {
            x: Math.max(-Math.PI/2, Math.min(Math.PI/2, localPlayer.rotation.x + action.deltaY)),
            y: localPlayer.rotation.y + action.deltaX,
            z: localPlayer.rotation.z,
          };
          sendPlayerMove({
            position: localPlayer.position,
            rotation: newRotation,
            velocity: { x: 0, y: 0, z: 0 },
          });
        }
        break;
      case 'fire':
        if (action.pressed && localPlayer) {
          // Calculate direction from rotation
          const direction = {
            x: Math.sin(localPlayer.rotation.y) * Math.cos(localPlayer.rotation.x),
            y: Math.sin(localPlayer.rotation.x),
            z: Math.cos(localPlayer.rotation.y) * Math.cos(localPlayer.rotation.x),
          };
          sendPlayerShoot({
            position: localPlayer.position,
            direction,
            weaponType: 'rifle',
          });
        }
        break;
      case 'reload':
        sendPlayerReload({ weaponType: 'rifle' });
        break;
      case 'jump':
        // Handle jump
        break;
      case 'ads':
        // Handle aim down sights
        break;
    }
  }, [localPlayer, sendPlayerMove, sendPlayerShoot, sendPlayerReload]);

  return {
    gameState,
    players,
    bullets,
    killFeed,
    isInGame,
    isJoining,
    localPlayer,
    localPlayerId,
    joinGame,
    leaveGame,
    sendPlayerMove,
    sendPlayerShoot,
    sendPlayerReload,
    sendPlayerAction,
  };
}
