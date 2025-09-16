import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Sphere } from "@react-three/drei";
import * as THREE from "three";
import { Bullet as BulletType } from "@shared/types";

interface BulletProps {
  bullet: BulletType;
}

export function Bullet({ bullet }: BulletProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const trailRef = useRef<THREE.Mesh>(null);

  // Update bullet position
  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Update position based on direction and speed
    const velocity = new THREE.Vector3(
      bullet.direction.x * bullet.speed * delta,
      bullet.direction.y * bullet.speed * delta,
      bullet.direction.z * bullet.speed * delta
    );

    meshRef.current.position.add(velocity);

    // Update trail effect
    if (trailRef.current) {
      trailRef.current.position.copy(meshRef.current.position);
      trailRef.current.position.add(velocity.clone().multiplyScalar(-0.5));
    }
  });

  // Set initial position
  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.position.set(
        bullet.position.x,
        bullet.position.y,
        bullet.position.z
      );
    }
  }, [bullet.position]);

  return (
    <group>
      {/* Bullet sphere */}
      <Sphere
        ref={meshRef}
        args={[0.02]}
        position={[bullet.position.x, bullet.position.y, bullet.position.z]}
      >
        <meshBasicMaterial color="#ffff00" emissive="#ffaa00" />
      </Sphere>

      {/* Bullet trail */}
      <mesh ref={trailRef}>
        <cylinderGeometry args={[0.005, 0.01, 0.2]} />
        <meshBasicMaterial 
          color="#ffaa00" 
          transparent 
          opacity={0.6}
        />
      </mesh>

      {/* Bullet glow effect */}
      <Sphere
        args={[0.05]}
        position={[bullet.position.x, bullet.position.y, bullet.position.z]}
      >
        <meshBasicMaterial 
          color="#ffff00" 
          transparent 
          opacity={0.2}
        />
      </Sphere>
    </group>
  );
}
