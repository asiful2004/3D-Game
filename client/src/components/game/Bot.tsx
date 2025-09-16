import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Box } from "@react-three/drei";
import * as THREE from "three";
import { Player } from "@shared/types";
import { Weapon } from "./Weapon";

interface BotProps {
  player: Player;
}

export function Bot({ player }: BotProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);

  // Update bot position and rotation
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

  // Health-based color for bot
  const healthColor = player.health > 75 ? "#00ff00" :
                     player.health > 50 ? "#ffff00" :
                     player.health > 25 ? "#ff8800" : "#ff0000";

  return (
    <group ref={groupRef}>
      {/* Bot body - distinctive red color */}
      <Box
        ref={bodyRef}
        args={[0.6, 1.8, 0.3]}
        position={[0, 0.9, 0]}
        castShadow
        receiveShadow
      >
        <meshLambertMaterial color="#ff6b6b" />
      </Box>

      {/* Bot head */}
      <Box
        args={[0.4, 0.4, 0.4]}
        position={[0, 1.9, 0]}
        castShadow
      >
        <meshLambertMaterial color={healthColor} />
      </Box>

      {/* Bot weapon */}
      <Weapon position={[0.3, 1.4, 0.5]} />

      {/* Bot indicator - glowing eyes */}
      <Box
        args={[0.1, 0.1, 0.1]}
        position={[-0.1, 1.95, 0.15]}
      >
        <meshBasicMaterial color="#ff0000" />
      </Box>
      <Box
        args={[0.1, 0.1, 0.1]}
        position={[0.1, 1.95, 0.15]}
      >
        <meshBasicMaterial color="#ff0000" />
      </Box>

      {/* Bot name label */}
      <Billboard position={[0, 2.5, 0]}>
        <Text
          fontSize={0.2}
          color="#ff6b6b"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="black"
        >
          {player.username} [BOT]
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

// Text placeholder
function Text({ children, ...props }: any) {
  return (
    <mesh {...props}>
      <planeGeometry args={[1.5, 0.3]} />
      <meshBasicMaterial color="#ff6b6b" transparent opacity={0.8} />
    </mesh>
  );
}
