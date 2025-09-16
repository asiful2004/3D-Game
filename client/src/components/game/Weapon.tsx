import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Box, Cylinder } from "@react-three/drei";
import * as THREE from "three";

interface WeaponProps {
  position?: [number, number, number];
  isReloading?: boolean;
  isFiring?: boolean;
}

export function Weapon({ position = [0, 0, 0], isReloading = false, isFiring = false }: WeaponProps) {
  const weaponRef = useRef<THREE.Group>(null);
  const muzzleRef = useRef<THREE.Mesh>(null);
  const recoilOffset = useRef(0);

  // Weapon recoil animation
  useFrame((state, delta) => {
    if (!weaponRef.current) return;

    // Recoil animation
    if (isFiring && recoilOffset.current < 0.1) {
      recoilOffset.current += delta * 2;
    } else if (!isFiring && recoilOffset.current > 0) {
      recoilOffset.current -= delta * 4;
    }

    // Apply recoil
    weaponRef.current.position.z = position[2] - recoilOffset.current;

    // Reload animation
    if (isReloading) {
      weaponRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 10) * 0.2;
    } else {
      weaponRef.current.rotation.z = 0;
    }

    // Muzzle flash
    if (muzzleRef.current) {
      muzzleRef.current.visible = isFiring;
    }
  });

  return (
    <group ref={weaponRef} position={position}>
      {/* Weapon body (rifle) */}
      <Box args={[0.1, 0.15, 0.8]} position={[0, 0, 0]} castShadow>
        <meshLambertMaterial color="#2a2a2a" />
      </Box>

      {/* Weapon barrel */}
      <Cylinder args={[0.02, 0.02, 0.5]} position={[0, 0, 0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <meshLambertMaterial color="#1a1a1a" />
      </Cylinder>

      {/* Weapon stock */}
      <Box args={[0.08, 0.12, 0.3]} position={[0, -0.05, -0.35]} castShadow>
        <meshLambertMaterial color="#3a2a1a" />
      </Box>

      {/* Weapon sight */}
      <Box args={[0.05, 0.05, 0.1]} position={[0, 0.1, 0.2]} castShadow>
        <meshLambertMaterial color="#4a4a4a" />
      </Box>

      {/* Muzzle flash */}
      <mesh ref={muzzleRef} position={[0, 0, 0.65]} visible={false}>
        <sphereGeometry args={[0.1, 8, 6]} />
        <meshBasicMaterial color="#ffff44" transparent opacity={0.8} />
      </mesh>

      {/* Weapon grip */}
      <Box args={[0.06, 0.2, 0.08]} position={[0, -0.15, -0.1]} castShadow>
        <meshLambertMaterial color="#2a2a2a" />
      </Box>

      {/* Trigger guard */}
      <Box args={[0.04, 0.08, 0.04]} position={[0, -0.1, -0.05]} castShadow>
        <meshLambertMaterial color="#1a1a1a" />
      </Box>
    </group>
  );
}
