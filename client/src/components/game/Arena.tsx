import { useRef } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { GAME_CONFIG } from "@shared/constants";

export function Arena() {
  const groundRef = useRef<THREE.Mesh>(null);
  
  // Load textures
  const grassTexture = useTexture("/textures/grass.png");
  const asphaltTexture = useTexture("/textures/asphalt.png");
  const woodTexture = useTexture("/textures/wood.jpg");

  // Configure texture repeat
  grassTexture.wrapS = grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.repeat.set(10, 10);
  
  asphaltTexture.wrapS = asphaltTexture.wrapT = THREE.RepeatWrapping;
  asphaltTexture.repeat.set(5, 5);

  const arenaSize = GAME_CONFIG.ARENA_SIZE;

  return (
    <group>
      {/* Ground */}
      <mesh 
        ref={groundRef}
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[arenaSize.x, arenaSize.z]} />
        <meshLambertMaterial map={grassTexture} />
      </mesh>

      {/* Arena walls */}
      <group>
        {/* North wall */}
        <mesh position={[0, 5, -arenaSize.z / 2]} castShadow receiveShadow>
          <boxGeometry args={[arenaSize.x, 10, 1]} />
          <meshLambertMaterial map={asphaltTexture} />
        </mesh>

        {/* South wall */}
        <mesh position={[0, 5, arenaSize.z / 2]} castShadow receiveShadow>
          <boxGeometry args={[arenaSize.x, 10, 1]} />
          <meshLambertMaterial map={asphaltTexture} />
        </mesh>

        {/* East wall */}
        <mesh position={[arenaSize.x / 2, 5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1, 10, arenaSize.z]} />
          <meshLambertMaterial map={asphaltTexture} />
        </mesh>

        {/* West wall */}
        <mesh position={[-arenaSize.x / 2, 5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1, 10, arenaSize.z]} />
          <meshLambertMaterial map={asphaltTexture} />
        </mesh>
      </group>

      {/* Cover objects for tactical gameplay */}
      <group>
        {/* Central platform */}
        <mesh position={[0, 1, 0]} castShadow receiveShadow>
          <boxGeometry args={[8, 2, 8]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>

        {/* Corner covers */}
        <mesh position={[-15, 2, -15]} castShadow receiveShadow>
          <boxGeometry args={[4, 4, 4]} />
          <meshLambertMaterial map={asphaltTexture} />
        </mesh>

        <mesh position={[15, 2, -15]} castShadow receiveShadow>
          <boxGeometry args={[4, 4, 4]} />
          <meshLambertMaterial map={asphaltTexture} />
        </mesh>

        <mesh position={[-15, 2, 15]} castShadow receiveShadow>
          <boxGeometry args={[4, 4, 4]} />
          <meshLambertMaterial map={asphaltTexture} />
        </mesh>

        <mesh position={[15, 2, 15]} castShadow receiveShadow>
          <boxGeometry args={[4, 4, 4]} />
          <meshLambertMaterial map={asphaltTexture} />
        </mesh>

        {/* Mid-field barriers */}
        <mesh position={[-10, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[2, 3, 6]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>

        <mesh position={[10, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[2, 3, 6]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>

        <mesh position={[0, 1.5, -10]} castShadow receiveShadow>
          <boxGeometry args={[6, 3, 2]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>

        <mesh position={[0, 1.5, 10]} castShadow receiveShadow>
          <boxGeometry args={[6, 3, 2]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>

        {/* Elevated sniper positions */}
        <group>
          <mesh position={[-20, 3, -20]} castShadow receiveShadow>
            <boxGeometry args={[3, 6, 3]} />
            <meshLambertMaterial map={asphaltTexture} />
          </mesh>
          
          <mesh position={[20, 3, 20]} castShadow receiveShadow>
            <boxGeometry args={[3, 6, 3]} />
            <meshLambertMaterial map={asphaltTexture} />
          </mesh>
        </group>

        {/* Small cover objects scattered around */}
        <mesh position={[-5, 0.5, -8]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 1, 1.5]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>

        <mesh position={[7, 0.5, -12]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 1, 1.5]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>

        <mesh position={[-8, 0.5, 12]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 1, 1.5]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>

        <mesh position={[5, 0.5, 8]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 1, 1.5]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>
      </group>

      {/* Skybox */}
      <mesh>
        <sphereGeometry args={[200, 60, 40]} />
        <meshBasicMaterial 
          color="#1a1a2e" 
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}
