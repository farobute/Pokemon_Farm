import { create } from 'zustand';
import { advanceGameTick } from '@/engine/tick';
import {
  CURRENT_SAVE_VERSION,
  type GameSaveState,
  type PokemonInstance,
  type WorkCategory,
} from '@/types';

const ALL_WORK_CATEGORIES: readonly WorkCategory[] = [
  'farming',
  'foraging',
  'woodcutting',
  'mining',
  'fishing',
  'exploration',
  'cooking',
  'crafting',
  'construction',
];

function createInitialGameState(nowMs = Date.now()): GameSaveState {
  const starterUid = 'starter-bulbasaur-001';
  const starterBulbasaur: PokemonInstance = {
    uid: starterUid,
    speciesId: 'bulbasaur',
    level: 1,
    exp: 0,
    currentSatiety: 100,
    maxSatiety: 100,
    innateTraits: [{ traitId: 'forest_gatherer', tier: 'uncommon' }],
    heldItemId: null,
    autoEatFoodId: 'berry_stew',
    autoEatThreshold: 0.3,
    activeBuffs: [],
    assignedSlotId: null,
  };

  const playerSkills = Object.fromEntries(
    ALL_WORK_CATEGORIES.map((category) => [
      category,
      { category, level: 1, exp: 0 },
    ]),
  ) as GameSaveState['playerSkills'];

  return {
    version: CURRENT_SAVE_VERSION,
    lastSavedAtMs: nowMs,
    partyUids: [starterUid],
    pokemonById: {
      [starterUid]: starterBulbasaur,
    },
    discoveredSpeciesIds: ['bulbasaur'],
    inventory: {
      oran_berry: 5,
      berry_stew: 3,
      poke_ball: 3,
    },
    ecologyPoints: 0,
    playerSkills,
    buildings: {},
    activeWorkSlots: {},
    activeExpeditions: {},
  };
}

export interface GameStore extends GameSaveState {
  activeTab: WorkCategory | 'party' | 'warehouse' | 'inventory';
  setActiveTab: (tab: GameStore['activeTab']) => void;
  tick: (deltaMs: number, nowMs?: number) => void;
  resetNewGame: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  ...createInitialGameState(),
  activeTab: 'party',
  setActiveTab: (tab) => set({ activeTab: tab }),
  tick: (deltaMs, nowMs = Date.now()) =>
    set((state) => advanceGameTick(state, deltaMs, nowMs)),
  resetNewGame: () => set({ ...createInitialGameState(), activeTab: 'party' }),
}));
