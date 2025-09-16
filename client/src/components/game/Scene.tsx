import { Suspense } from "react";
import { OrbitControls, Stats } from "@react-three/drei";
import * as THREE from "three";
import { Arena } from "./Arena";
import { Player } from "./Player";
import { Bot } from "./Bot";
import { Bullet } from "./Bullet";
import { Camera } from "./Camera";
import { useGameState } from "@/hooks/useGameState";

export function Scene() {
  const { gameState, players, bullets, localPlayerId } = useGameState();

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
      />
      
      {/* Fog for atmosphere */}
      <fog attach="fog" args={['#1a1a2e', 30, 100]} />

      <Suspense fallback={null}>
        {/* Arena environment */}
        <Arena />

        {/* Local player camera controller */}
        {localPlayerId && (
          <Camera playerId={localPlayerId} />
        )}

        {/* All players */}
        {Object.values(players).map((player) => (
          player.isBot ? (
            <Bot key={player.id} player={player} />
          ) : (
            <Player 
              key={player.id} 
              player={player} 
              isLocal={player.id === localPlayerId}
            />
          )
        ))}

        {/* All bullets */}
        {Object.values(bullets).map((bullet) => (
          <Bullet key={bullet.id} bullet={bullet} />
        ))}
      </Suspense>

      {/* Debug controls (only in development) */}
      {import.meta.env.DEV && (
        <>
          <Stats />
          {/* <OrbitControls enablePan={false} enableZoom={false} enableRotate={false} /> */}
        </>
      )}
    </>
  );
}
