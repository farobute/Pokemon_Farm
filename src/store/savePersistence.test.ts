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

  it('migrates legacy v3 active farming work slots into passive farmPlots and farmSupervisorUid', () => {
    const base = createInitialGameState(1000);
    const starterUid = base.partyUids[0]!;
    const legacyV3 = {
      ...base,
      version: 3,
      farmPlots: undefined,
      farmSupervisorUid: undefined,
      masteryById: undefined,
      pokemonById: {
        [starterUid]: {
          ...base.pokemonById[starterUid]!,
          assignedSlotId: 'farm:0',
        },
      },
      activeWorkSlots: {
        'farm:0': {
          slotId: 'farm:0',
          category: 'farming' as const,
          taskId: 'farm_sweet_wheat',
          assignedPokemonUid: starterUid,
          plotIndex: 0,
          progressMs: 1200,
        },
      },
    };

    const migrated = migrateSaveData(legacyV3, 5000);
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrated!.activeWorkSlots['farm:0']).toBeUndefined();
    expect(migrated!.farmPlots[0]!.cropTaskId).toBe('farm_sweet_wheat');
    expect(migrated!.farmSupervisorUid).toBe(starterUid);
    expect(migrated!.pokemonById[starterUid]!.assignedSlotId).toBe('farm:supervisor');
  });
});
