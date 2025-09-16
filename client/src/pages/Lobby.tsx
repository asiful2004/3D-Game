import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Play, 
  LogOut, 
  Settings, 
  Trophy, 
  Target, 
  Users, 
  Gamepad2,
  Signal,
  Clock
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { useGameState } from "@/hooks/useGameState";
import { toast } from "sonner";

export default function Lobby() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const { socket, isConnected } = useSocket();
  const { joinGame, isJoining } = useGameState();
  const [userStats, setUserStats] = useState<any>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setLocation("/login");
      return;
    }
  }, [isAuthenticated, setLocation]);

  // Load user stats
  useEffect(() => {
    const loadStats = async () => {
      try {
        const response = await fetch("/api/game/stats", {
          credentials: "include",
        });
        
        if (response.ok) {
          const data = await response.json();
          setUserStats(data.stats);
        }
      } catch (error) {
        console.error("Failed to load stats:", error);
      } finally {
        setIsLoadingStats(false);
      }
    };

    loadStats();
  }, []);

  const handleJoinGame = async () => {
    try {
      await joinGame();
      setLocation("/game");
    } catch (error: any) {
      toast.error(error.message || "Failed to join game");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setLocation("/");
      toast.success("Logged out successfully");
    } catch (error) {
      toast.error("Failed to logout");
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="loading-spinner mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Navigation */}
      <nav className="flex items-center justify-between p-6 bg-black/20 backdrop-blur-sm">
        <div className="flex items-center space-x-2">
          <Target className="h-8 w-8 text-blue-400" />
          <span className="text-2xl font-bold text-white">TacticalArena</span>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Signal className={`h-4 w-4 ${isConnected ? 'text-green-400' : 'text-red-400'}`} />
            <span className="text-white text-sm">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          
          <span className="text-white">
            Welcome, <strong>{user.username}</strong>
          </span>
          
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="text-white hover:text-red-400"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Actions */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Play */}
            <Card className="bg-black/40 backdrop-blur-sm border-gray-600">
              <CardHeader>
                <CardTitle className="text-2xl text-white flex items-center">
                  <Gamepad2 className="h-6 w-6 mr-2 text-blue-400" />
                  Quick Play
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-gray-300">
                    Jump into a tactical arena match. You'll be matched with players and bots for intense combat.
                  </p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    <Badge variant="secondary" className="bg-blue-600/20 text-blue-300">
                      10 Players Max
                    </Badge>
                    <Badge variant="secondary" className="bg-green-600/20 text-green-300">
                      AI Bot Fill
                    </Badge>
                    <Badge variant="secondary" className="bg-purple-600/20 text-purple-300">
                      Deathmatch
                    </Badge>
                  </div>
                  
                  <Button
                    onClick={handleJoinGame}
                    disabled={isJoining || !isConnected}
                    size="lg"
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isJoining ? (
                      <div className="flex items-center">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Finding Match...
                      </div>
                    ) : (
                      <>
                        <Play className="h-5 w-5 mr-2" />
                        Find Match
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Game Modes */}
            <Card className="bg-black/40 backdrop-blur-sm border-gray-600">
              <CardHeader>
                <CardTitle className="text-xl text-white">Game Modes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg border border-blue-600/30">
                    <div>
                      <h4 className="text-white font-medium">Free-for-All Deathmatch</h4>
                      <p className="text-gray-400 text-sm">Eliminate opponents to reach the target score</p>
                    </div>
                    <Badge className="bg-green-600 text-white">Available</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                    <div>
                      <h4 className="text-gray-400 font-medium">Team Deathmatch</h4>
                      <p className="text-gray-500 text-sm">Coming soon</p>
                    </div>
                    <Badge variant="secondary">Soon</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                    <div>
                      <h4 className="text-gray-400 font-medium">Ranked Mode</h4>
                      <p className="text-gray-500 text-sm">Coming soon</p>
                    </div>
                    <Badge variant="secondary">Soon</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Player Stats */}
            <Card className="bg-black/40 backdrop-blur-sm border-gray-600">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center">
                  <Trophy className="h-5 w-5 mr-2 text-yellow-400" />
                  Your Stats
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingStats ? (
                  <div className="text-center">
                    <div className="loading-spinner mx-auto mb-2" />
                    <p className="text-gray-400 text-sm">Loading stats...</p>
                  </div>
                ) : userStats ? (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-300">Total Kills</span>
                      <span className="text-white font-semibold">{userStats.totalKills}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Total Deaths</span>
                      <span className="text-white font-semibold">{userStats.totalDeaths}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">K/D Ratio</span>
                      <span className="text-white font-semibold">
                        {userStats.totalDeaths > 0 ? (userStats.totalKills / userStats.totalDeaths).toFixed(2) : userStats.totalKills.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Matches Played</span>
                      <span className="text-white font-semibold">{userStats.totalMatches}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Win Rate</span>
                      <span className="text-white font-semibold">{(userStats.winRate * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-400">
                    <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No stats yet</p>
                    <p className="text-xs">Play your first match!</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Controls Guide */}
            <Card className="bg-black/40 backdrop-blur-sm border-gray-600">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center">
                  <Settings className="h-5 w-5 mr-2 text-gray-400" />
                  Controls
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Move</span>
                    <span className="text-white font-mono">WASD</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Look</span>
                    <span className="text-white font-mono">Mouse</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Fire</span>
                    <span className="text-white font-mono">LMB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Aim</span>
                    <span className="text-white font-mono">RMB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Reload</span>
                    <span className="text-white font-mono">R</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Jump</span>
                    <span className="text-white font-mono">Space</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="space-y-3">
              <Link href="/contact">
                <Button variant="outline" className="w-full text-white border-gray-600 hover:bg-gray-800">
                  Contact Support
                </Button>
              </Link>
              
              <Link href="/">
                <Button variant="ghost" className="w-full text-gray-400 hover:text-white">
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
