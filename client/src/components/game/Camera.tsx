import { useRef, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CONTROLS, GAME_CONFIG } from "@shared/constants";

interface CameraProps {
  playerId: string;
}

export function Camera({ playerId }: CameraProps) {
  const { camera } = useThree();
  const { players, sendPlayerMove, sendPlayerShoot, sendPlayerReload } = useGameState();
  const isMobile = useIsMobile();
  
  const [, getKeys] = useKeyboardControls();
  
  const velocityRef = useRef(new THREE.Vector3());
  const directionRef = useRef(new THREE.Vector3());
  const isOnGroundRef = useRef(true);
  const mouseSensitivity = 0.002;
  const moveSpeed = GAME_CONFIG.MOVEMENT_SPEED;
  
  const player = players[playerId];

  // Mouse look controls (desktop only)
  useEffect(() => {
    if (isMobile) return;

    const handleMouseMove = (event: MouseEvent) => {
      if (document.pointerLockElement) {
        const deltaX = event.movementX * mouseSensitivity;
        const deltaY = event.movementY * mouseSensitivity;
        
        // Update camera rotation
        camera.rotation.y -= deltaX;
        camera.rotation.x -= deltaY;
        
        // Clamp vertical rotation
        camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camera.rotation.x));
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, [camera, isMobile]);

  // Keyboard controls and movement
  useFrame((state, delta) => {
    if (!player) return;

    const keys = getKeys();
    
    // Handle keyboard input (desktop only)
    if (!isMobile) {
      // Movement input
      directionRef.current.set(0, 0, 0);
      
      if (keys[CONTROLS.FORWARD]) directionRef.current.z -= 1;
      if (keys[CONTROLS.BACKWARD]) directionRef.current.z += 1;
      if (keys[CONTROLS.LEFT]) directionRef.current.x -= 1;
      if (keys[CONTROLS.RIGHT]) directionRef.current.x += 1;
      
      // Normalize movement direction
      if (directionRef.current.length() > 0) {
        directionRef.current.normalize();
        
        // Apply camera rotation to movement direction
        const euler = new THREE.Euler(0, camera.rotation.y, 0);
        directionRef.current.applyEuler(euler);
      }
      
      // Apply movement
      velocityRef.current.x = directionRef.current.x * moveSpeed;
      velocityRef.current.z = directionRef.current.z * moveSpeed;
      
      // Jumping
      if (keys[CONTROLS.JUMP] && isOnGroundRef.current) {
        velocityRef.current.y = GAME_CONFIG.JUMP_FORCE;
        isOnGroundRef.current = false;
      }
      
      // Shooting
      if (keys[CONTROLS.FIRE]) {
        handleShoot();
      }
      
      // Reloading
      if (keys[CONTROLS.RELOAD]) {
        handleReload();
      }
    }
    
    // Apply gravity
    velocityRef.current.y += GAME_CONFIG.GRAVITY * delta;
    
    // Update position
    const newPosition = new THREE.Vector3(
      player.position.x + velocityRef.current.x * delta,
      player.position.y + velocityRef.current.y * delta,
      player.position.z + velocityRef.current.z * delta
    );
    
    // Ground collision
    if (newPosition.y <= GAME_CONFIG.PLAYER_HEIGHT) {
      newPosition.y = GAME_CONFIG.PLAYER_HEIGHT;
      velocityRef.current.y = 0;
      isOnGroundRef.current = true;
    }
    
    // Arena bounds
    const halfArena = GAME_CONFIG.ARENA_SIZE.x / 2 - GAME_CONFIG.PLAYER_RADIUS;
    newPosition.x = Math.max(-halfArena, Math.min(halfArena, newPosition.x));
    newPosition.z = Math.max(-halfArena, Math.min(halfArena, newPosition.z));
    
    // Update camera position
    camera.position.copy(newPosition);
    
    // Send movement to server
    if (directionRef.current.length() > 0 || velocityRef.current.length() > 0) {
      sendPlayerMove({
        position: {
          x: newPosition.x,
          y: newPosition.y,
          z: newPosition.z,
        },
        rotation: {
          x: camera.rotation.x,
          y: camera.rotation.y,
          z: camera.rotation.z,
        },
        velocity: {
          x: velocityRef.current.x,
          y: velocityRef.current.y,
          z: velocityRef.current.z,
        },
      });
    }
  });

  const handleShoot = () => {
    if (!player || player.ammo <= 0) return;
    
    // Calculate shoot direction from camera
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(camera.quaternion);
    
    sendPlayerShoot({
      position: {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      },
      direction: {
        x: direction.x,
        y: direction.y,
        z: direction.z,
      },
      weaponType: 'rifle',
    });
  };

  const handleReload = () => {
    sendPlayerReload({ weaponType: 'rifle' });
  };

  // Set initial camera position
  useEffect(() => {
    if (player) {
      camera.position.set(
        player.position.x,
        player.position.y,
        player.position.z
      );
    }
  }, [player, camera]);

  return null;
}
