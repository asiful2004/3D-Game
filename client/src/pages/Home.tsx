import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play, Zap, Users, Target, Shield, Trophy } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Placeholder screenshots - in production, these would be actual game screenshots
  const screenshots = [
    "Arena Combat Screenshot",
    "Tactical Gameplay Screenshot", 
    "Multiplayer Action Screenshot"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % screenshots.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [screenshots.length]);

  const features = [
    {
      icon: <Target className="h-6 w-6" />,
      title: "Tactical Combat",
      description: "Fast-paced arena combat with realistic weapon mechanics and strategic gameplay"
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: "Multiplayer Action",
      description: "Fight against real players and intelligent AI bots in intense deathmatch battles"
    },
    {
      icon: <Zap className="h-6 w-6" />,
      title: "Instant Matchmaking",
      description: "Jump into action within seconds with our smart matchmaking system"
    },
    {
      icon: <Shield className="h-6 w-6" />,
      title: "Cross-Platform",
      description: "Play on desktop with mouse & keyboard or mobile with optimized touch controls"
    },
    {
      icon: <Trophy className="h-6 w-6" />,
      title: "Competitive Ranking",
      description: "Track your progress with detailed statistics and climb the leaderboards"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Navigation */}
      <nav className="flex items-center justify-between p-6 bg-black/20 backdrop-blur-sm">
        <div className="flex items-center space-x-2">
          <Target className="h-8 w-8 text-blue-400" />
          <span className="text-2xl font-bold text-white">TacticalArena</span>
        </div>
        
        <div className="flex items-center space-x-4">
          <Link href="/contact">
            <Button variant="ghost" className="text-white hover:text-blue-400">
              Contact
            </Button>
          </Link>
          
          {isAuthenticated ? (
            <div className="flex items-center space-x-4">
              <span className="text-white">Welcome, {user?.username}</span>
              <Link href="/lobby">
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Play className="h-4 w-4 mr-2" />
                  Play Now
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Link href="/login">
                <Button variant="outline" className="text-white border-white hover:bg-white hover:text-black">
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-6 py-20 text-center">
        <div className="max-w-4xl mx-auto">
          <Badge variant="secondary" className="mb-6 bg-blue-600/20 text-blue-300 border-blue-600/30">
            Browser-Based 3D Shooter
          </Badge>
          
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            Tactical Arena
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
              Combat
            </span>
          </h1>
          
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Experience intense 3D tactical combat in your browser. Fast-paced arena battles, 
            intelligent AI bots, and competitive multiplayer action await.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            {isAuthenticated ? (
              <Link href="/lobby">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-3">
                  <Play className="h-5 w-5 mr-2" />
                  Enter Arena
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/register">
                  <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-3">
                    <Play className="h-5 w-5 mr-2" />
                    Play Now - Free
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-black text-lg px-8 py-3">
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Game Preview */}
        <div className="mt-16 max-w-4xl mx-auto">
          <Card className="bg-black/40 backdrop-blur-sm border-gray-600">
            <CardContent className="p-8">
              <div className="aspect-video bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20" />
                <div className="text-center z-10">
                  <div className="w-20 h-20 mx-auto mb-4 bg-blue-600/30 rounded-full flex items-center justify-center">
                    <Play className="h-10 w-10 text-blue-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">
                    {screenshots[currentImageIndex]}
                  </h3>
                  <p className="text-gray-300">
                    Real-time 3D gameplay footage
                  </p>
                </div>
                
                {/* Animated dots for screenshot carousel */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  {screenshots.map((_, index) => (
                    <div
                      key={index}
                      className={`w-2 h-2 rounded-full transition-all ${
                        index === currentImageIndex ? 'bg-blue-400' : 'bg-gray-600'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Features Section */}
      <section className="px-6 py-20 bg-black/20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Why Choose TacticalArena?
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Experience the future of browser-based competitive gaming with cutting-edge 3D graphics and gameplay.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="bg-black/40 backdrop-blur-sm border-gray-600 hover:border-blue-500/50 transition-colors">
                <CardContent className="p-6">
                  <div className="flex items-center mb-4">
                    <div className="w-12 h-12 bg-blue-600/20 rounded-lg flex items-center justify-center text-blue-400 mr-4">
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-semibold text-white">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="text-gray-300">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How to Play Section */}
      <section className="px-6 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-8">How to Play</h2>
          
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="space-y-4">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto">
                1
              </div>
              <h3 className="text-xl font-semibold text-white">Create Account</h3>
              <p className="text-gray-300">Sign up with your email and create your unique player profile.</p>
            </div>
            
            <div className="space-y-4">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto">
                2
              </div>
              <h3 className="text-xl font-semibold text-white">Join Match</h3>
              <p className="text-gray-300">Enter the lobby and get matched with players of similar skill level.</p>
            </div>
            
            <div className="space-y-4">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto">
                3
              </div>
              <h3 className="text-xl font-semibold text-white">Dominate</h3>
              <p className="text-gray-300">Use tactical gameplay and precision aiming to achieve victory.</p>
            </div>
          </div>

          <div className="bg-black/40 backdrop-blur-sm rounded-lg p-8 border border-gray-600">
            <h3 className="text-2xl font-semibold text-white mb-4">Controls</h3>
            <div className="grid md:grid-cols-2 gap-6 text-left">
              <div>
                <h4 className="text-lg font-semibold text-blue-400 mb-2">Desktop (PC)</h4>
                <ul className="space-y-1 text-gray-300">
                  <li><span className="font-mono bg-gray-800 px-2 py-1 rounded">WASD</span> - Movement</li>
                  <li><span className="font-mono bg-gray-800 px-2 py-1 rounded">Mouse</span> - Look around</li>
                  <li><span className="font-mono bg-gray-800 px-2 py-1 rounded">LMB</span> - Fire weapon</li>
                  <li><span className="font-mono bg-gray-800 px-2 py-1 rounded">RMB</span> - Aim down sights</li>
                  <li><span className="font-mono bg-gray-800 px-2 py-1 rounded">R</span> - Reload</li>
                  <li><span className="font-mono bg-gray-800 px-2 py-1 rounded">Space</span> - Jump</li>
                </ul>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-blue-400 mb-2">Mobile</h4>
                <ul className="space-y-1 text-gray-300">
                  <li>• Virtual joystick for movement</li>
                  <li>• Touch and drag to look around</li>
                  <li>• Tap fire button to shoot</li>
                  <li>• Dedicated ADS and reload buttons</li>
                  <li>• Optimized UI for touch screens</li>
                  <li>• Aim assist for mobile players</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="px-6 py-20 bg-gradient-to-r from-blue-900/50 to-purple-900/50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready for Combat?
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            Join thousands of players in the ultimate tactical arena experience.
          </p>
          
          {isAuthenticated ? (
            <Link href="/lobby">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-3">
                <Play className="h-5 w-5 mr-2" />
                Enter Arena Now
              </Button>
            </Link>
          ) : (
            <Link href="/register">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-3">
                <Play className="h-5 w-5 mr-2" />
                Start Playing - Free
              </Button>
            </Link>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black/40 backdrop-blur-sm py-8">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Target className="h-6 w-6 text-blue-400" />
            <span className="text-xl font-bold text-white">TacticalArena</span>
          </div>
          <p className="text-gray-400 mb-4">
            The ultimate browser-based tactical arena shooter experience.
          </p>
          <div className="flex justify-center space-x-6 text-sm text-gray-400">
            <Link href="/contact" className="hover:text-blue-400 transition-colors">
              Contact Us
            </Link>
            <span>•</span>
            <span>Privacy Policy</span>
            <span>•</span>
            <span>Terms of Service</span>
          </div>
          <p className="text-gray-500 text-sm mt-4">
            © 2025 TacticalArena. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
