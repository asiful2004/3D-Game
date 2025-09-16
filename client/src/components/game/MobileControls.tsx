import { useRef, useEffect, useState } from "react";
import { useGameState } from "@/hooks/useGameState";

export function MobileControls() {
  const { sendPlayerAction } = useGameState();
  const [joystickActive, setJoystickActive] = useState(false);
  const [joystickPosition, setJoystickPosition] = useState({ x: 0, y: 0 });
  const [isFiring, setIsFiring] = useState(false);
  const [isAiming, setIsAiming] = useState(false);
  
  const joystickRef = useRef<HTMLDivElement>(null);
  const lookAreaRef = useRef<HTMLDivElement>(null);

  // Handle movement joystick
  const handleJoystickStart = (e: React.TouchEvent) => {
    e.preventDefault();
    setJoystickActive(true);
    handleJoystickMove(e);
  };

  const handleJoystickMove = (e: React.TouchEvent) => {
    if (!joystickActive || !joystickRef.current) return;
    
    const rect = joystickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const touch = e.touches[0];
    const deltaX = touch.clientX - centerX;
    const deltaY = touch.clientY - centerY;
    
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    const maxDistance = rect.width / 2;
    
    if (distance <= maxDistance) {
      setJoystickPosition({
        x: (deltaX / maxDistance),
        y: -(deltaY / maxDistance) // Invert Y for game coordinates
      });
    } else {
      const angle = Math.atan2(deltaY, deltaX);
      setJoystickPosition({
        x: Math.cos(angle),
        y: -Math.sin(angle)
      });
    }
  };

  const handleJoystickEnd = () => {
    setJoystickActive(false);
    setJoystickPosition({ x: 0, y: 0 });
  };

  // Handle look controls
  const handleLookStart = (e: React.TouchEvent) => {
    e.preventDefault();
  };

  const handleLookMove = (e: React.TouchEvent) => {
    if (!lookAreaRef.current) return;
    
    const touch = e.touches[0];
    const deltaX = e.nativeEvent.movementX || 0;
    const deltaY = e.nativeEvent.movementY || 0;
    
    // Send look input to game
    sendPlayerAction({
      type: 'look',
      deltaX: deltaX * 0.002,
      deltaY: deltaY * 0.002,
    });
  };

  // Handle fire button
  const handleFireStart = (e: React.TouchEvent) => {
    e.preventDefault();
    setIsFiring(true);
    sendPlayerAction({ type: 'fire', pressed: true });
  };

  const handleFireEnd = () => {
    setIsFiring(false);
    sendPlayerAction({ type: 'fire', pressed: false });
  };

  // Handle ADS button
  const handleADSStart = (e: React.TouchEvent) => {
    e.preventDefault();
    setIsAiming(true);
    sendPlayerAction({ type: 'ads', pressed: true });
  };

  const handleADSEnd = () => {
    setIsAiming(false);
    sendPlayerAction({ type: 'ads', pressed: false });
  };

  // Handle reload button
  const handleReload = (e: React.TouchEvent) => {
    e.preventDefault();
    sendPlayerAction({ type: 'reload' });
  };

  // Handle jump button
  const handleJump = (e: React.TouchEvent) => {
    e.preventDefault();
    sendPlayerAction({ type: 'jump' });
  };

  // Send movement updates
  useEffect(() => {
    if (joystickActive) {
      sendPlayerAction({
        type: 'move',
        x: joystickPosition.x,
        y: joystickPosition.y,
      });
    } else {
      sendPlayerAction({
        type: 'move',
        x: 0,
        y: 0,
      });
    }
  }, [joystickPosition, joystickActive, sendPlayerAction]);

  return (
    <div className="mobile-controls">
      {/* Movement Joystick */}
      <div className="flex flex-col items-start space-y-2">
        <div
          ref={joystickRef}
          className="joystick"
          onTouchStart={handleJoystickStart}
          onTouchMove={handleJoystickMove}
          onTouchEnd={handleJoystickEnd}
        >
          <div
            className="joystick-handle"
            style={{
              transform: `translate(${joystickPosition.x * 30}px, ${-joystickPosition.y * 30}px)`
            }}
          />
        </div>
        <div className="text-white text-xs text-center">Move</div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col space-y-3">
        {/* Fire Button */}
        <button
          className={`mobile-button ${isFiring ? 'bg-red-600' : 'bg-red-500/60'} w-16 h-16`}
          onTouchStart={handleFireStart}
          onTouchEnd={handleFireEnd}
        >
          🔫
        </button>

        {/* ADS Button */}
        <button
          className={`mobile-button ${isAiming ? 'bg-blue-600' : 'bg-blue-500/60'}`}
          onTouchStart={handleADSStart}
          onTouchEnd={handleADSEnd}
        >
          🎯
        </button>

        {/* Reload Button */}
        <button
          className="mobile-button bg-yellow-500/60"
          onTouchStart={handleReload}
        >
          ⚡
        </button>

        {/* Jump Button */}
        <button
          className="mobile-button bg-green-500/60"
          onTouchStart={handleJump}
        >
          ⬆️
        </button>
      </div>

      {/* Look Area (covers most of the screen) */}
      <div
        ref={lookAreaRef}
        className="absolute inset-0 z-0"
        style={{ 
          left: '120px', 
          right: '120px', 
          top: '0', 
          bottom: '120px',
          background: 'transparent'
        }}
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
      />

      {/* Instructions */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        <div className="text-white/60 text-center text-sm">
          <div>Drag here to look around</div>
        </div>
      </div>
    </div>
  );
}
