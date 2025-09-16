import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { Player, Bullet, GameState } from "@shared/types";

interface GameStore {
  // Game state
  gameState: GameState | null;
  players: Record<string, Player>;
  bullets: Record<string, Bullet>;
  localPlayerId: string | null;
  
  // UI state
  isInGame: boolean;
  isLoading: boolean;
  showSettings: boolean;
  showScoreboard: boolean;
  
  // Audio state
  isMuted: boolean;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  
  // Graphics settings
  quality: 'low' | 'medium' | 'high';
  fov: number;
  mouseSensitivity: number;
  showFPS: boolean;
  
  // Actions
  setGameState: (state: GameState | null) => void;
  setPlayers: (players: Record<string, Player>) => void;
  setBullets: (bullets: Record<string, Bullet>) => void;
  setLocalPlayerId: (id: string | null) => void;
  
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;
  removePlayer: (playerId: string) => void;
  
  addBullet: (bullet: Bullet) => void;
  removeBullet: (bulletId: string) => void;
  
  setIsInGame: (inGame: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  toggleSettings: () => void;
  toggleScoreboard: () => void;
  
  setMuted: (muted: boolean) => void;
  setMasterVolume: (volume: number) => void;
  setSfxVolume: (volume: number) => void;
  setMusicVolume: (volume: number) => void;
  
  setQuality: (quality: 'low' | 'medium' | 'high') => void;
  setFOV: (fov: number) => void;
  setMouseSensitivity: (sensitivity: number) => void;
  setShowFPS: (show: boolean) => void;
  
  reset: () => void;
}

export const useGameStore = create<GameStore>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    gameState: null,
    players: {},
    bullets: {},
    localPlayerId: null,
    
    isInGame: false,
    isLoading: false,
    showSettings: false,
    showScoreboard: false,
    
    isMuted: false,
    masterVolume: 1.0,
    sfxVolume: 0.8,
    musicVolume: 0.6,
    
    quality: 'medium',
    fov: 75,
    mouseSensitivity: 1.0,
    showFPS: false,
    
    // Game state actions
    setGameState: (state) => set({ gameState: state }),
    setPlayers: (players) => set({ players }),
    setBullets: (bullets) => set({ bullets }),
    setLocalPlayerId: (id) => set({ localPlayerId: id }),
    
    updatePlayer: (playerId, updates) => set((state) => ({
      players: {
        ...state.players,
        [playerId]: {
          ...state.players[playerId],
          ...updates,
        },
      },
    })),
    
    removePlayer: (playerId) => set((state) => {
      const newPlayers = { ...state.players };
      delete newPlayers[playerId];
      return { players: newPlayers };
    }),
    
    addBullet: (bullet) => set((state) => ({
      bullets: {
        ...state.bullets,
        [bullet.id]: bullet,
      },
    })),
    
    removeBullet: (bulletId) => set((state) => {
      const newBullets = { ...state.bullets };
      delete newBullets[bulletId];
      return { bullets: newBullets };
    }),
    
    // UI actions
    setIsInGame: (inGame) => set({ isInGame: inGame }),
    setIsLoading: (loading) => set({ isLoading: loading }),
    toggleSettings: () => set((state) => ({ showSettings: !state.showSettings })),
    toggleScoreboard: () => set((state) => ({ showScoreboard: !state.showScoreboard })),
    
    // Audio actions
    setMuted: (muted) => set({ isMuted: muted }),
    setMasterVolume: (volume) => set({ masterVolume: Math.max(0, Math.min(1, volume)) }),
    setSfxVolume: (volume) => set({ sfxVolume: Math.max(0, Math.min(1, volume)) }),
    setMusicVolume: (volume) => set({ musicVolume: Math.max(0, Math.min(1, volume)) }),
    
    // Graphics actions
    setQuality: (quality) => set({ quality }),
    setFOV: (fov) => set({ fov: Math.max(60, Math.min(120, fov)) }),
    setMouseSensitivity: (sensitivity) => set({ mouseSensitivity: Math.max(0.1, Math.min(5, sensitivity)) }),
    setShowFPS: (show) => set({ showFPS: show }),
    
    // Reset everything
    reset: () => set({
      gameState: null,
      players: {},
      bullets: {},
      localPlayerId: null,
      isInGame: false,
      isLoading: false,
      showSettings: false,
      showScoreboard: false,
    }),
  }))
);

// Persist settings to localStorage
useGameStore.subscribe(
  (state) => ({
    isMuted: state.isMuted,
    masterVolume: state.masterVolume,
    sfxVolume: state.sfxVolume,
    musicVolume: state.musicVolume,
    quality: state.quality,
    fov: state.fov,
    mouseSensitivity: state.mouseSensitivity,
    showFPS: state.showFPS,
  }),
  (settings) => {
    localStorage.setItem('game-settings', JSON.stringify(settings));
  }
);

// Load settings from localStorage on initialization
const savedSettings = localStorage.getItem('game-settings');
if (savedSettings) {
  try {
    const settings = JSON.parse(savedSettings);
    useGameStore.setState(settings);
  } catch (error) {
    console.error('Failed to load saved settings:', error);
  }
}
