import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Canvas } from "@react-three/fiber";
import { KeyboardControls } from "@react-three/drei";
import { Scene } from "@/components/game/Scene";
import { HUD } from "@/components/game/HUD";
import { MobileControls } from "@/components/game/MobileControls";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { useGameState } from "@/hooks/useGameState";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CONTROLS } from "@shared/constants";

// Define control mappings
const keyMap = [
  { name: CONTROLS.FORWARD, keys: ['KeyW', 'ArrowUp'] },
  { name: CONTROLS.BACKWARD, keys: ['KeyS', 'ArrowDown'] },
  { name: CONTROLS.LEFT, keys: ['KeyA', 'ArrowLeft'] },
  { name: CONTROLS.RIGHT, keys: ['KeyD', 'ArrowRight'] },
  { name: CONTROLS.JUMP, keys: ['Space'] },
  { name: CONTROLS.FIRE, keys: ['Mouse0'] },
  { name: CONTROLS.ADS, keys: ['Mouse2'] },
  { name: CONTROLS.RELOAD, keys: ['KeyR'] },
  { name: CONTROLS.SPRINT, keys: ['ShiftLeft'] },
];

export default function Game() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { socket, isConnected } = useSocket();
  const { gameState, isInGame, leaveGame } = useGameState();
  const isMobile = useIsMobile();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Redirect to lobby if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setLocation("/login");
      return;
    }
  }, [isAuthenticated, setLocation]);

  // Handle escape key to leave game
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        leaveGame();
        setLocation("/lobby");
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [leaveGame, setLocation]);

  // Pointer lock for mouse controls (desktop only)
  useEffect(() => {
    if (!isMobile && canvasRef.current) {
      const canvas = canvasRef.current;
      
      const handleClick = () => {
        canvas.requestPointerLock();
      };

      canvas.addEventListener('click', handleClick);
      return () => canvas.removeEventListener('click', handleClick);
    }
  }, [isMobile]);

  // Show loading if not connected or not in game
  if (!isConnected || !isInGame) {
    return (
      <div className="game-container flex items-center justify-center">
        <div className="text-center text-white">
          <div className="loading-spinner mx-auto mb-4" />
          <p className="text-lg">
            {!isConnected ? "Connecting to server..." : "Loading game..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="game-container">
      <KeyboardControls map={keyMap}>
        <Canvas
          ref={canvasRef}
          camera={{
            fov: 75,
            near: 0.1,
            far: 1000,
            position: [0, 1.8, 0],
          }}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
          }}
          shadows
          className="w-full h-full"
        >
          <Scene />
        </Canvas>

        {/* Game HUD */}
        <div className="game-hud">
          <HUD />
          
          {/* Mobile controls */}
          {isMobile && <MobileControls />}
          
          {/* Crosshair */}
          <div className="crosshair" />
          
          {/* ESC hint for desktop */}
          {!isMobile && (
            <div className="absolute top-4 left-4 text-white/60 text-sm">
              Press ESC to exit
            </div>
          )}
        </div>
      </KeyboardControls>
    </div>
  );
}
