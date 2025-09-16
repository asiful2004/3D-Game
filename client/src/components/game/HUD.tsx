import { useGameState } from "@/hooks/useGameState";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { Target, Heart, Shield, Zap, Users, Clock, Trophy } from "lucide-react";
import { useEffect, useState } from "react";

export function HUD() {
  const { gameState, players, localPlayer, killFeed } = useGameState();
  const isMobile = useIsMobile();
  const [timeRemaining, setTimeRemaining] = useState<number>(0);

  // Calculate time remaining
  useEffect(() => {
    if (!gameState?.startTime || !gameState?.timeLimit) return;

    const interval = setInterval(() => {
      const elapsed = (Date.now() - gameState.startTime) / 1000;
      const remaining = Math.max(0, gameState.timeLimit - elapsed);
      setTimeRemaining(remaining);
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState?.startTime, gameState?.timeLimit]);

  if (!localPlayer || !gameState) {
    return null;
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const topPlayers = Object.values(players)
    .sort((a, b) => b.kills - a.kills)
    .slice(0, 5);

  return (
    <div className={`absolute inset-0 pointer-events-none ${isMobile ? 'text-sm' : 'text-base'}`}>
      {/* Top HUD - Health, Armor, Ammo */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
        {/* Health and Armor */}
        <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 space-y-2">
          <div className="flex items-center space-x-2">
            <Heart className="h-4 w-4 text-red-400" />
            <span className="text-white font-semibold">{localPlayer.health}</span>
            <div className="health-bar w-16">
              <div 
                className="stat-bar-fill"
                style={{ width: `${localPlayer.health}%` }}
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Shield className="h-4 w-4 text-blue-400" />
            <span className="text-white font-semibold">{localPlayer.armor}</span>
            <div className="stat-bar w-16">
              <div 
                className="stat-bar-fill bg-blue-400"
                style={{ width: `${localPlayer.armor}%` }}
              />
            </div>
          </div>
        </div>

        {/* Match Info */}
        <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 text-center">
          <div className="flex items-center space-x-2 text-white">
            <Clock className="h-4 w-4" />
            <span className="font-mono">{formatTime(timeRemaining)}</span>
          </div>
          <div className="text-gray-300 text-xs">
            Target: {gameState.targetScore} kills
          </div>
        </div>

        {/* Ammo */}
        <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <Zap className="h-4 w-4 text-yellow-400" />
            <span className="text-white font-semibold text-lg">{localPlayer.ammo}</span>
            <span className="text-gray-300">/30</span>
          </div>
          <div className="ammo-bar w-16 mt-1">
            <div 
              className="stat-bar-fill"
              style={{ width: `${(localPlayer.ammo / 30) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Scoreboard */}
      <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm rounded-lg p-3 min-w-[200px]">
        <div className="flex items-center space-x-2 mb-2">
          <Trophy className="h-4 w-4 text-yellow-400" />
          <span className="text-white font-semibold">Leaderboard</span>
        </div>
        <div className="space-y-1">
          {topPlayers.map((player, index) => (
            <div key={player.id} className="flex justify-between items-center text-sm">
              <span className={`${player.id === localPlayer.id ? 'text-blue-400 font-semibold' : 'text-white'} truncate max-w-[120px]`}>
                {index + 1}. {player.username}{player.isBot ? ' [BOT]' : ''}
              </span>
              <span className="text-gray-300">{player.kills}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Kill Feed */}
      <div className="killfeed">
        {killFeed.slice(-5).map((kill, index) => (
          <div key={`${kill.timestamp}-${index}`} className="killfeed-item">
            <span className={kill.killerId === localPlayer.id ? 'text-green-400' : 'text-white'}>
              {kill.killerName}
            </span>
            <span className="text-gray-400 mx-2">
              {kill.isHeadshot ? '💀' : '→'}
            </span>
            <span className={kill.victimId === localPlayer.id ? 'text-red-400' : 'text-white'}>
              {kill.victimName}
            </span>
          </div>
        ))}
      </div>

      {/* Personal Stats */}
      <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-sm rounded-lg p-3">
        <div className="flex items-center space-x-4 text-white">
          <div className="text-center">
            <div className="text-lg font-bold text-green-400">{localPlayer.kills}</div>
            <div className="text-xs text-gray-300">KILLS</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-red-400">{localPlayer.deaths}</div>
            <div className="text-xs text-gray-300">DEATHS</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-blue-400">
              {localPlayer.deaths > 0 ? (localPlayer.kills / localPlayer.deaths).toFixed(1) : localPlayer.kills.toFixed(1)}
            </div>
            <div className="text-xs text-gray-300">K/D</div>
          </div>
        </div>
      </div>

      {/* Player Count */}
      <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-sm rounded-lg p-3">
        <div className="flex items-center space-x-2 text-white">
          <Users className="h-4 w-4" />
          <span>{Object.keys(players).length}/{gameState.maxPlayers}</span>
        </div>
      </div>

      {/* Low health warning */}
      {localPlayer.health < 25 && (
        <div className="absolute inset-0 pointer-events-none">
          <div 
            className="absolute inset-0 border-4 border-red-500 animate-pulse"
            style={{ 
              borderImage: 'linear-gradient(45deg, transparent 30%, red 50%, transparent 70%) 1',
              animation: 'pulse 0.5s infinite'
            }}
          />
        </div>
      )}

      {/* Reload indicator */}
      {localPlayer.ammo === 0 && (
        <div className="absolute bottom-1/4 left-1/2 transform -translate-x-1/2 text-center">
          <div className="bg-red-600/80 text-white px-4 py-2 rounded-lg animate-pulse">
            <span className="font-bold">RELOAD!</span>
            <div className="text-sm">Press R</div>
          </div>
        </div>
      )}
    </div>
  );
}
