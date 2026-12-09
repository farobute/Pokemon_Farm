import { describe, expect, it } from 'vitest';
import {
  advanceGameTick,
  applyMasteryExpGain,
  calculateMasteryExpGain,
  calculatePokemonWorkStats,
  deductSatietyWithAutoEat,
  evolvePokemonInstance,
  feedPokemonDish,
  getActivePartyTeamAuras,
  getEcologyWarehouseExpansionCost,
  getGlobalBonusSummary,
  getHighestInnateTraitTier,
  getMasteryEntry,
  getMaxWarehouseCapacity,
  simulateOfflineProgress,
} from '@/engine';
import { CURRENT_SAVE_VERSION, type GameSaveState, type PokemonInstance } from '@/types';

function makeStarterSave(): GameSaveState {
  const starter: PokemonInstance = {
    uid: 'p1',
    speciesId: 'bulbasaur',
    level: 16,
    exp: 0,
    currentSatiety: 40,
    maxSatiety: 100,
    innateTraits: [{ traitId: 'forest_gatherer', tier: 'rare' }],
    heldItemId: null,
    autoEatFoodId: 'berry_stew',
    autoEatThreshold: 0.3,
    activeBuffs: [],
    assignedSlotId: 'work:p1',
  };

  return {
    version: CURRENT_SAVE_VERSION,
    lastSavedAtMs: 1_000,
    partyUids: ['p1'],
    pokemonById: { p1: starter },
    discoveredSpeciesIds: ['bulbasaur'],
    collectedSpecialIds: [],
    totalCapturedCount: 0,
    inventory: { berry_stew: 2, poke_ball: 5, honey_mint_tea: 1 },
    ecologyPoints: 0,
    ecologyWarehouseExpansions: 0,
    playerSkills: {
      farming: { category: 'farming', level: 1, exp: 0 },
      foraging: { category: 'foraging', level: 1, exp: 0 },
      woodcutting: { category: 'woodcutting', level: 1, exp: 0 },
      mining: { category: 'mining', level: 1, exp: 0 },
      fishing: { category: 'fishing', level: 1, exp: 0 },
      psychic: { category: 'psychic', level: 1, exp: 0 },
      scavenging: { category: 'scavenging', level: 1, exp: 0 },
      commission: { category: 'commission', level: 1, exp: 0 },
      exploration: { category: 'exploration', level: 1, exp: 0 },
      cooking: { category: 'cooking', level: 1, exp: 0 },
      crafting: { category: 'crafting', level: 1, exp: 0 },
      construction: { category: 'construction', level: 1, exp: 0 },
    },
    buildings: {},
    masteryById: {},
    farmPlots: [
      { plotIndex: 0, cropTaskId: null, progressMs: 0, readyToHarvest: false },
    ],
    farmSupervisorUid: null,
    psychicSchools: {},
    commissionBoard: [],
    activeCommissions: [],
    activeWorkSlots: {
      'work:p1': {
        slotId: 'work:p1',
        category: 'foraging',
        taskId: 'forage_edge_grove',
        assignedPokemonUid: 'p1',
        progressMs: 0,
      },
    },
    activeExpeditions: {},
    activeWorkshop: null,
    workshopAssistants: {},
    autoCatchPolicy: {
      enabled: true,
      pokeballItemId: 'poke_ball',
      onlyUncaughtSpecies: false,
      minInnateTraitTier: 'common',
    },
    activityLogs: [],
  };
}

describe('Core idle engine mechanics', () => {
  it('awakens an additional non-duplicate innate trait on each evolution (up to 3 traits)', () => {
    const base = makeStarterSave().pokemonById['p1']!;
    const evo1 = evolvePokemonInstance(base, () => 0.5);
    expect(evo1).not.toBeNull();
    expect(evo1!.evolved.speciesId).toBe('ivysaur');
    expect(evo1!.evolved.innateTraits.length).toBe(2);
    expect(evo1!.evolved.innateTraits[0]!.traitId).not.toBe(
      evo1!.evolved.innateTraits[1]!.traitId,
    );

    const lv32Ivysaur: PokemonInstance = { ...evo1!.evolved, level: 32 };
    const evo2 = evolvePokemonInstance(lv32Ivysaur, () => 0.8);
    expect(evo2).not.toBeNull();
    expect(evo2!.evolved.speciesId).toBe('venusaur');
    expect(evo2!.evolved.innateTraits.length).toBe(3);

    const uniqueIds = new Set(evo2!.evolved.innateTraits.map((t) => t.traitId));
    expect(uniqueIds.size).toBe(3);
  });

  it('triggers auto-eat below threshold and pauses work when food runs out, resuming once fed', () => {
    const save = makeStarterSave();
    const p1 = save.pokemonById['p1']!;

    // Current 40/100; deducting 15 drops to 25/100 (<= 30% threshold), should auto-eat 1 berry_stew (+45 -> 70)
    const afterEat = deductSatietyWithAutoEat(p1, { berry_stew: 1 }, 15, 2_000);
    expect(afterEat.pokemon.currentSatiety).toBe(70);
    expect(afterEat.inventory['berry_stew']).toBeUndefined();
    expect(afterEat.isStarving).toBe(false);

    // Starve completely with empty inventory
    const starvingSave: GameSaveState = {
      ...save,
      inventory: {},
      pokemonById: {
        p1: { ...p1, currentSatiety: 1 },
      },
    };
    const ticked = advanceGameTick(starvingSave, 5_000, 7_000, { rng: () => 0.1 });
    expect(ticked.pokemonById['p1']!.currentSatiety).toBe(0);
    expect(ticked.activeWorkSlots['work:p1']!.pausedReason).toBe('starving');

    // Replenish berry_stew -> next tick auto-eats and resumes working
    const refilled: GameSaveState = {
      ...ticked,
      inventory: { ...ticked.inventory, berry_stew: 2 },
    };
    const resumed = advanceGameTick(refilled, 3_000, 10_000, { rng: () => 0.1 });
    expect(resumed.activeWorkSlots['work:p1']!.pausedReason).toBeUndefined();
    expect(resumed.pokemonById['p1']!.currentSatiety).toBeGreaterThan(0);
  });

  it('amplifies innate trait effectiveness with temporary dish buffs and applies held item traits', () => {
    const save = makeStarterSave();
    const p1 = save.pokemonById['p1']!;

    const baseStats = calculatePokemonWorkStats(p1, 'foraging', 4000, 2, 2_000, 1, {});
    const fed = feedPokemonDish(p1, save.inventory, 'honey_mint_tea', 2_000);
    expect(fed.fed).toBe(true);

    const buffedStats = calculatePokemonWorkStats(
      fed.pokemon,
      'foraging',
      4000,
      2,
      3_000,
      1,
      {},
    );
    expect(buffedStats.speedBonusPct).toBeGreaterThan(baseStats.speedBonusPct);
    expect(buffedStats.effectiveDurationMs).toBeLessThan(baseStats.effectiveDurationMs);

    // After buff expires (10 min = 600,000ms), returns to base
    const expiredStats = calculatePokemonWorkStats(
      fed.pokemon,
      'foraging',
      4000,
      2,
      700_000,
      1,
      {},
    );
    expect(expiredStats.speedBonusPct).toBe(baseStats.speedBonusPct);

    // Equipping rocky_helmet_common adds mining double drop chance
    const withHelmet: PokemonInstance = { ...p1, heldItemId: 'rocky_helmet_common' };
    const miningStats = calculatePokemonWorkStats(withHelmet, 'mining', 4000, 2, 2_000, 1, {});
    expect(miningStats.doubleDropChance).toBeCloseTo(0.12);
  });

  it('simulates offline progress including exploration auto-capture and produces an accurate report', () => {
    const save = makeStarterSave();
    const expeditionSave: GameSaveState = {
      ...save,
      inventory: { berry_stew: 20, poke_ball: 5 },
      activeWorkSlots: {},
      activeExpeditions: {
        main: {
          slotId: 'main',
          zoneId: 'emerald_outskirts',
          squadPokemonUids: ['p1'],
          progressMs: 0,
        },
      },
    };

    const { nextState, report } = simulateOfflineProgress(
      expeditionSave,
      30_000,
      40_000,
      () => 0.15, // deterministic low roll guarantees drops & catches
    );

    expect(report).not.toBeNull();
    expect(report!.pokemonCaptured.length).toBeGreaterThan(0);
    expect(nextState.totalCapturedCount).toBe(report!.pokemonCaptured.length);
    expect(Object.keys(nextState.pokemonById).length).toBe(
      1 + report!.pokemonCaptured.length,
    );
  });

  it('scales warehouse capacity and cost across multiple ecology point expansions', () => {
    expect(getEcologyWarehouseExpansionCost(0)).toBe(15);
    expect(getEcologyWarehouseExpansionCost(1)).toBe(25);
    expect(getEcologyWarehouseExpansionCost(3)).toBe(45);

    expect(getMaxWarehouseCapacity({}, 0)).toBe(25);
    expect(getMaxWarehouseCapacity({}, 2)).toBe(45);
    expect(
      getMaxWarehouseCapacity({ ecological_pasture: { buildingId: 'ecological_pasture', level: 1 } }, 2),
    ).toBe(70);
  });

  it('accumulates per-entry mastery independently and improves task efficiency', () => {
    const res1 = applyMasteryExpGain({}, 'forage_edge_grove', 120);
    expect(getMasteryEntry(res1.masteryById, 'forage_edge_grove').level).toBeGreaterThan(1);
    expect(getMasteryEntry(res1.masteryById, 'chop_soft_birch').level).toBe(1);

    const save = makeStarterSave();
    const p1 = save.pokemonById['p1']!;
    const lv1Stats = calculatePokemonWorkStats(p1, 'foraging', 4000, 2, 2000, 1, {}, 1);
    const lv40Stats = calculatePokemonWorkStats(p1, 'foraging', 4000, 2, 2000, 1, {}, 40);
    expect(lv40Stats.effectiveDurationMs).toBeLessThan(lv1Stats.effectiveDurationMs);
    expect(lv40Stats.doubleDropChance).toBeGreaterThan(lv1Stats.doubleDropChance);
  });

  it('supports passive farming without supervisor (readyToHarvest) and multi-round auto-harvest with supervisor', () => {
    const base = makeStarterSave();
    // 1. Without supervisor: grows over 10+ min and stops at readyToHarvest
    const passiveSave: GameSaveState = {
      ...base,
      activeWorkSlots: {},
      inventory: {},
      farmPlots: [
        { plotIndex: 0, cropTaskId: 'farm_sweet_wheat', progressMs: 0, readyToHarvest: false },
      ],
      farmSupervisorUid: null,
    };

    const after15MinManual = simulateOfflineProgress(
      passiveSave,
      15 * 60 * 1000,
      20 * 60 * 1000,
      () => 0.2,
    );
    expect(after15MinManual.nextState.farmPlots[0]!.readyToHarvest).toBe(true);
    expect(after15MinManual.nextState.inventory['sweet_wheat']).toBeUndefined();

    // 2. With supervisor & food: auto-harvests multiple rounds over 30 min across 2 plots
    const supervisedSave: GameSaveState = {
      ...passiveSave,
      inventory: { berry_stew: 10 },
      buildings: { terraced_fields: { buildingId: 'terraced_fields', level: 1 } },
      farmPlots: [
        { plotIndex: 0, cropTaskId: 'farm_sweet_wheat', progressMs: 0, readyToHarvest: false },
        { plotIndex: 1, cropTaskId: 'farm_sweet_wheat', progressMs: 0, readyToHarvest: false },
      ],
      farmSupervisorUid: 'p1',
    };

    const after30MinAuto = simulateOfflineProgress(
      supervisedSave,
      30 * 60 * 1000,
      35 * 60 * 1000,
      () => 0.2,
    );
    expect(after30MinAuto.nextState.inventory['sweet_wheat']).toBeGreaterThan(60);
    expect(
      getMasteryEntry(after30MinAuto.nextState.masteryById, 'farm_sweet_wheat').level,
    ).toBeGreaterThan(1);
  });

  it('activates one-stage evolution team auras only when in party and deduplicates same-name auras', () => {
    const base = makeStarterSave();
    const gyarados1: PokemonInstance = {
      ...base.pokemonById['p1']!,
      uid: 'g1',
      speciesId: 'gyarados',
    };
    const gyarados2: PokemonInstance = {
      ...gyarados1,
      uid: 'g2',
    };
    const arcanineInWarehouse: PokemonInstance = {
      ...gyarados1,
      uid: 'a1',
      speciesId: 'arcanine',
    };

    // Only g1, g2 in party; a1 in warehouse
    const auras = getActivePartyTeamAuras(['p1', 'g1', 'g2'], {
      p1: base.pokemonById['p1']!,
      g1: gyarados1,
      g2: gyarados2,
      a1: arcanineInWarehouse,
    });

    expect(auras.length).toBe(1);
    expect(auras[0]!.aura.id).toBe('rain_dance');

    const fishingBonus = getGlobalBonusSummary(
      {
        partyUids: ['p1', 'g1', 'g2'],
        pokemonById: {
          p1: base.pokemonById['p1']!,
          g1: gyarados1,
          g2: gyarados2,
          a1: arcanineInWarehouse,
        },
        collectedSpecialIds: [],
      },
      'fishing',
    );
    expect(fishingBonus.speedBonusPct).toBe(18);
  });

  it('handles special collection capture without warehouse space and repeat encounter conversion', () => {
    const base = makeStarterSave();
    const mewBonuses = getGlobalBonusSummary(
      { partyUids: base.partyUids, pokemonById: base.pokemonById, collectedSpecialIds: ['mew'] },
      'foraging',
    );
    expect(mewBonuses.catchRateBonusPct).toBe(20);
    expect(mewBonuses.masteryExpBonusPct).toBe(15);

    // Simulate fishing_star work_encounter_capture trait when warehouse is full
    const fisher: PokemonInstance = {
      ...base.pokemonById['p1']!,
      uid: 'f1',
      speciesId: 'squirtle',
      innateTraits: [{ traitId: 'fishing_star', tier: 'legendary' }],
      assignedSlotId: 'work:f1',
    };
    const fullSave: GameSaveState = {
      ...base,
      partyUids: ['f1'],
      pokemonById: { f1: fisher },
      activeWorkSlots: {
        'work:f1': {
          slotId: 'work:f1',
          category: 'fishing',
          taskId: 'fish_clear_stream',
          assignedPokemonUid: 'f1',
          progressMs: 0,
        },
      },
    };
    // Fill warehouse to max capacity (3 + 25 = 28)
    for (let i = 0; i < 27; i++) {
      fullSave.pokemonById[`filler-${i}`] = { ...fisher, uid: `filler-${i}` };
    }

    const ticked = advanceGameTick(fullSave, 4_000, 10_000, { rng: () => 0.05 });
    expect(ticked.ecologyPoints).toBe(12);
  });

  it('aggregates psychic school global bonuses and runs psychic shard resonance', () => {
    const base = makeStarterSave();
    const ralts: PokemonInstance = {
      ...base.pokemonById['p1']!,
      uid: 'r1',
      speciesId: 'ralts',
      assignedSlotId: 'work:r1',
    };
    const psychicSave: GameSaveState = {
      ...base,
      partyUids: ['r1'],
      pokemonById: { r1: ralts },
      psychicSchools: {
        viridian_force: { schoolId: 'viridian_force', slotRanks: [3, 2, 1] },
        aura_force: { schoolId: 'aura_force', slotRanks: [4, 0, 0] },
      },
      activeWorkSlots: {
        'work:r1': {
          slotId: 'work:r1',
          category: 'psychic',
          taskId: 'viridian_force',
          assignedPokemonUid: 'r1',
          progressMs: 0,
        },
      },
    };

    const gBonus = getGlobalBonusSummary(psychicSave, 'exploration');
    expect(gBonus.speedBonusPct).toBe(9); // 3 * 3%
    expect(gBonus.masteryExpBonusPct).toBe(10); // 2 * 5%
    expect(gBonus.catchRateBonusPct).toBe(4); // 1 * 4%
    expect(gBonus.explorationPowerBonusPct).toBe(20); // 4 * 5%

    const ticked = advanceGameTick(psychicSave, 5_000, 10_000, { rng: () => 0.5 });
    expect(ticked.inventory['viridian_shard']).toBeGreaterThan(0);
  });

  it('handles scavenging success loot and failure stun cooldown without HP penalty', () => {
    const base = makeStarterSave();
    const zigzagoon: PokemonInstance = {
      ...base.pokemonById['p1']!,
      uid: 'z1',
      speciesId: 'zigzagoon',
      assignedSlotId: 'work:z1',
    };
    const scavSave: GameSaveState = {
      ...base,
      partyUids: ['z1'],
      pokemonById: { z1: zigzagoon },
      inventory: { berry_stew: 5 },
      activeWorkSlots: {
        'work:z1': {
          slotId: 'work:z1',
          category: 'scavenging',
          taskId: 'abandoned_camp',
          assignedPokemonUid: 'z1',
          progressMs: 0,
        },
      },
    };

    // High roll (0.99 > successRate) triggers stun cooldown
    const failedTick = advanceGameTick(scavSave, 4_000, 10_000, { rng: () => 0.99 });
    expect(failedTick.activeWorkSlots['work:z1']!.stunRemainingMs).toBeGreaterThan(0);

    // Low roll (0.01 <= successRate) succeeds and collects loot
    const successTick = advanceGameTick(scavSave, 4_000, 10_000, { rng: () => 0.01 });
    expect(successTick.activeWorkSlots['work:z1']!.stunRemainingMs).toBeUndefined();
    expect(successTick.inventory['soft_wood']).toBeGreaterThan(0);
  });

  it('completes 30-minute flying/dragon commissions during offline simulation and awards ecology points & mastery', () => {
    const base = makeStarterSave();
    const pidgey: PokemonInstance = {
      ...base.pokemonById['p1']!,
      uid: 'pid1',
      speciesId: 'pidgey',
      currentSatiety: 90,
      maxSatiety: 90,
      assignedSlotId: 'commission:comm-1',
    };
    const commSave: GameSaveState = {
      ...base,
      partyUids: ['pid1'],
      pokemonById: { pid1: pidgey },
      activeWorkSlots: {},
      activeCommissions: [
        {
          commissionId: 'comm-1',
          offerId: 'offer-1',
          templateId: 'comm_berry_supply',
          assignedPokemonUid: 'pid1',
          progressMs: 0,
        },
      ],
    };

    const { nextState, report } = simulateOfflineProgress(
      commSave,
      30 * 60 * 1000,
      35 * 60 * 1000,
      () => 0.1,
    );

    expect(report).not.toBeNull();
    expect(nextState.activeCommissions.length).toBe(0);
    expect(nextState.ecologyPoints).toBe(18);
    expect(nextState.pokemonById['pid1']!.assignedSlotId).toBeNull();
    expect(
      getMasteryEntry(nextState.masteryById, 'comm_berry_supply').level,
    ).toBeGreaterThan(1);
  });

  it('scales mastery EXP and work EXP (player & Pokémon) with current mastery level and identifies highest trait tier', () => {
    const lv1MasteryGain = calculateMasteryExpGain(4000, 0, 1);
    const lv50MasteryGain = calculateMasteryExpGain(4000, 0, 50);
    expect(lv50MasteryGain).toBeGreaterThan(lv1MasteryGain * 2);

    const save = makeStarterSave();
    const p1 = save.pokemonById['p1']!;
    const lv1Work = calculatePokemonWorkStats(p1, 'foraging', 4000, 2, 2000, 1, {}, 1);
    const lv50Work = calculatePokemonWorkStats(p1, 'foraging', 4000, 2, 2000, 1, {}, 50);
    expect(lv50Work.expMultiplier).toBeGreaterThan(lv1Work.expMultiplier);
    expect(lv50Work.playerExpMultiplier).toBeGreaterThan(lv1Work.playerExpMultiplier);

    const mixedPoke: PokemonInstance = {
      ...p1,
      innateTraits: [
        { traitId: 'forest_gatherer', tier: 'common' },
        { traitId: 'keen_forager', tier: 'rare' },
      ],
    };
    expect(getHighestInnateTraitTier(mixedPoke)).toBe('rare');
  });
});
