import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Box, Cylinder } from "@react-three/drei";
import * as THREE from "three";
import { Player as PlayerType } from "@shared/types";
import { Weapon } from "./Weapon";

interface PlayerProps {
  player: PlayerType;
  isLocal: boolean;
}

export function Player({ player, isLocal }: PlayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Mesh>(null);

  // Update player position and rotation
  useFrame(() => {
    if (!groupRef.current) return;

    // Smoothly interpolate position
    groupRef.current.position.lerp(
      new THREE.Vector3(player.position.x, player.position.y, player.position.z),
      0.1
    );

    // Update rotation
    groupRef.current.rotation.y = player.rotation.y;
  });

  // Health-based color
  const healthColor = player.health > 75 ? "#00ff00" :
                     player.health > 50 ? "#ffff00" :
                     player.health > 25 ? "#ff8800" : "#ff0000";

  // Don't render local player body (first-person view)
  if (isLocal) {
    return (
      <group ref={groupRef}>
        <Weapon position={[0.3, 1.4, 0.5]} />
      </group>
    );
  }

  return (
    <group ref={groupRef}>
      {/* Player body */}
      <Box
        ref={bodyRef}
        args={[0.6, 1.8, 0.3]}
        position={[0, 0.9, 0]}
        castShadow
        receiveShadow
      >
        <meshLambertMaterial color={player.isBot ? "#ff6b6b" : "#4dabf7"} />
      </Box>

      {/* Player head */}
      <Box
        ref={headRef}
        args={[0.4, 0.4, 0.4]}
        position={[0, 1.9, 0]}
        castShadow
      >
        <meshLambertMaterial color={healthColor} />
      </Box>

      {/* Weapon */}
      <Weapon position={[0.3, 1.4, 0.5]} />

      {/* Player name label */}
      <Billboard position={[0, 2.5, 0]}>
        <Text
          fontSize={0.2}
          color="white"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="black"
        >
          {player.username}
        </Text>
      </Billboard>

      {/* Health bar */}
      <Billboard position={[0, 2.2, 0]}>
        <Box args={[1, 0.1, 0.01]}>
          <meshBasicMaterial color="#333333" />
        </Box>
        <Box 
          args={[player.health / 100, 0.08, 0.02]} 
          position={[-(1 - player.health / 100) / 2, 0, 0.01]}
        >
          <meshBasicMaterial color={healthColor} />
        </Box>
      </Billboard>
    </group>
  );
}

// Billboard component for always facing camera
function Billboard({ children, ...props }: any) {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ camera }) => {
    if (ref.current) {
      ref.current.lookAt(camera.position);
    }
  });

  return <group ref={ref} {...props}>{children}</group>;
}

// Text component placeholder - in production you'd use @react-three/drei Text
function Text({ children, ...props }: any) {
  return (
    <mesh {...props}>
      <planeGeometry args={[1, 0.3]} />
      <meshBasicMaterial color="white" transparent opacity={0.8} />
    </mesh>
  );
}
