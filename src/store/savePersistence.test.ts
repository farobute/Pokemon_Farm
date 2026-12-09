import { describe, expect, it } from 'vitest';
import { CURRENT_SAVE_VERSION } from '@/types';
import {
  createInitialGameState,
  exportSaveToJson,
  importSaveFromJson,
  migrateSaveData,
} from './savePersistence';

describe('Save migration and JSON import/export', () => {
  it('migrates legacy v1 save data missing v2 fields smoothly', () => {
    const base = createInitialGameState(1000);
    const legacyV1 = {
      version: 1,
      lastSavedAtMs: 1000,
      partyUids: base.partyUids,
      pokemonById: base.pokemonById,
      discoveredSpeciesIds: ['bulbasaur'],
      inventory: { poke_ball: 2 },
      ecologyPoints: 15,
      playerSkills: base.playerSkills,
      buildings: {},
      activeWorkSlots: {},
      activeExpeditions: {},
    };

    const migrated = migrateSaveData(legacyV1, 5000);
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrated!.ecologyPoints).toBe(15);
    expect(migrated!.ecologyWarehouseExpansions).toBe(0);
    expect(migrated!.activeWorkshop).toBeNull();
    expect(migrated!.autoCatchPolicy.pokeballItemId).toBe('poke_ball');
  });

  it('roundtrips save export and import accurately', () => {
    const state = createInitialGameState(2000);
    const json = exportSaveToJson(state);
    const imported = importSaveFromJson(json, 3000);
    expect(imported).not.toBeNull();
    expect(imported!.partyUids).toEqual(state.partyUids);
    expect(imported!.inventory).toEqual(state.inventory);
  });
});
