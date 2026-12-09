import {
  generateCommissionBoard,
  getMaxFarmPlots,
  normalizeFarmPlots,
} from '@/engine';
import {
  CURRENT_SAVE_VERSION,
  type FarmPlotState,
  type GameSaveState,
  type PokemonInstance,
  type WorkCategory,
} from '@/types';

export const SAVE_STORAGE_KEY = 'pokemon_ecology_farm_save';

export const ALL_WORK_CATEGORIES: readonly WorkCategory[] = [
  'farming',
  'foraging',
  'woodcutting',
  'mining',
  'fishing',
  'psychic',
  'scavenging',
  'commission',
  'exploration',
  'cooking',
  'crafting',
  'construction',
];

export function createInitialGameState(nowMs = Date.now()): GameSaveState {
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
    collectedSpecialIds: [],
    totalCapturedCount: 0,
    inventory: {
      red_apricorn: 4,
      oran_berry: 6,
      berry_stew: 4,
      poke_ball: 5,
    },
    ecologyPoints: 0,
    ecologyWarehouseExpansions: 0,
    playerSkills,
    masteryById: {},
    farmPlots: [
      { plotIndex: 0, cropTaskId: null, progressMs: 0, readyToHarvest: false },
    ],
    farmSupervisorUid: null,
    psychicSchools: {},
    commissionBoard: generateCommissionBoard(1, {}, nowMs),
    activeCommissions: [],
    buildings: {},
    activeWorkSlots: {},
    activeExpeditions: {},
    activeWorkshop: null,
    workshopAssistants: {},
    autoCatchPolicy: {
      enabled: true,
      pokeballItemId: 'poke_ball',
      onlyUncaughtSpecies: false,
      minInnateTraitTier: 'common',
    },
    activityLogs: [
      {
        id: `init-${nowMs}`,
        timestampMs: nowMs,
        kind: 'system',
        message: '你带着初始伙伴妙蛙种子踏入了生机勃勃的无人区生态农场！',
      },
    ],
  };
}

/**
 * 向后兼容存档迁移器（支持 v1 -> v2 及缺省字段安全补齐）
 */
export function migrateSaveData(raw: unknown, nowMs = Date.now()): GameSaveState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<Record<keyof GameSaveState, unknown>>;

  if (
    !obj.pokemonById ||
    typeof obj.pokemonById !== 'object' ||
    !Array.isArray(obj.partyUids)
  ) {
    return null;
  }

  const fallback = createInitialGameState(nowMs);
  const rawSkills =
    obj.playerSkills && typeof obj.playerSkills === 'object'
      ? (obj.playerSkills as Partial<GameSaveState['playerSkills']>)
      : {};

  const mergedSkills = { ...fallback.playerSkills };
  for (const cat of ALL_WORK_CATEGORIES) {
    const s = rawSkills[cat];
    if (s && typeof s.level === 'number' && typeof s.exp === 'number') {
      mergedSkills[cat] = { category: cat, level: s.level, exp: s.exp };
    }
  }

  const migratedBuildings =
    obj.buildings && typeof obj.buildings === 'object'
      ? (obj.buildings as GameSaveState['buildings'])
      : {};
  const migratedPokemonById = { ...(obj.pokemonById as GameSaveState['pokemonById']) };
  const migratedWorkSlots =
    obj.activeWorkSlots && typeof obj.activeWorkSlots === 'object'
      ? { ...(obj.activeWorkSlots as GameSaveState['activeWorkSlots']) }
      : {};
  const migratedPartyUids = obj.partyUids.filter(
    (u): u is string => typeof u === 'string',
  );

  // 平滑迁移旧版 farming 槽位至新被动农田结构（不损坏旧存档）
  const maxPlots = getMaxFarmPlots(migratedBuildings);
  let migratedFarmPlots: FarmPlotState[] = Array.isArray(obj.farmPlots)
    ? normalizeFarmPlots(obj.farmPlots as FarmPlotState[], maxPlots)
    : normalizeFarmPlots([], maxPlots);
  let migratedSupervisorUid: string | null =
    typeof obj.farmSupervisorUid === 'string' &&
    migratedPartyUids.includes(obj.farmSupervisorUid)
      ? obj.farmSupervisorUid
      : null;

  for (const [slotId, slot] of Object.entries(migratedWorkSlots)) {
    if (slot && slot.category === 'farming') {
      const idx = slot.plotIndex ?? 0;
      if (idx >= 0 && idx < migratedFarmPlots.length && !Array.isArray(obj.farmPlots)) {
        migratedFarmPlots[idx] = {
          plotIndex: idx,
          cropTaskId: slot.taskId,
          progressMs: 0,
          readyToHarvest: false,
        };
      }
      const worker = migratedPokemonById[slot.assignedPokemonUid];
      if (!migratedSupervisorUid && worker && migratedPartyUids.includes(worker.uid)) {
        migratedSupervisorUid = worker.uid;
        migratedPokemonById[worker.uid] = {
          ...worker,
          assignedSlotId: 'farm:supervisor',
        };
      } else if (worker && worker.assignedSlotId === slotId) {
        migratedPokemonById[worker.uid] = { ...worker, assignedSlotId: null };
      }
      delete migratedWorkSlots[slotId];
    }
  }

  return {
    version: CURRENT_SAVE_VERSION,
    lastSavedAtMs:
      typeof obj.lastSavedAtMs === 'number' ? obj.lastSavedAtMs : nowMs,
    partyUids: migratedPartyUids,
    pokemonById: migratedPokemonById,
    discoveredSpeciesIds: Array.isArray(obj.discoveredSpeciesIds)
      ? obj.discoveredSpeciesIds.filter((s): s is string => typeof s === 'string')
      : fallback.discoveredSpeciesIds,
    collectedSpecialIds: Array.isArray(obj.collectedSpecialIds)
      ? obj.collectedSpecialIds.filter((s): s is string => typeof s === 'string')
      : [],
    totalCapturedCount:
      typeof obj.totalCapturedCount === 'number' ? obj.totalCapturedCount : 0,
    inventory:
      obj.inventory && typeof obj.inventory === 'object'
        ? (obj.inventory as Record<string, number>)
        : {},
    ecologyPoints:
      typeof obj.ecologyPoints === 'number' ? obj.ecologyPoints : 0,
    ecologyWarehouseExpansions:
      typeof obj.ecologyWarehouseExpansions === 'number'
        ? Math.max(0, Math.floor(obj.ecologyWarehouseExpansions))
        : 0,
    playerSkills: mergedSkills,
    masteryById:
      obj.masteryById && typeof obj.masteryById === 'object'
        ? (obj.masteryById as GameSaveState['masteryById'])
        : {},
    farmPlots: migratedFarmPlots,
    farmSupervisorUid: migratedSupervisorUid,
    psychicSchools:
      obj.psychicSchools && typeof obj.psychicSchools === 'object'
        ? (obj.psychicSchools as GameSaveState['psychicSchools'])
        : {},
    commissionBoard:
      Array.isArray(obj.commissionBoard) && obj.commissionBoard.length > 0
        ? (obj.commissionBoard as GameSaveState['commissionBoard'])
        : generateCommissionBoard(mergedSkills.commission.level, migratedBuildings, nowMs),
    activeCommissions: Array.isArray(obj.activeCommissions)
      ? (obj.activeCommissions as GameSaveState['activeCommissions'])
      : [],
    buildings: migratedBuildings,
    activeWorkSlots: migratedWorkSlots,
    activeExpeditions:
      obj.activeExpeditions && typeof obj.activeExpeditions === 'object'
        ? (obj.activeExpeditions as GameSaveState['activeExpeditions'])
        : {},
    activeWorkshop:
      obj.activeWorkshop && typeof obj.activeWorkshop === 'object'
        ? (obj.activeWorkshop as GameSaveState['activeWorkshop'])
        : null,
    workshopAssistants:
      obj.workshopAssistants && typeof obj.workshopAssistants === 'object'
        ? (obj.workshopAssistants as GameSaveState['workshopAssistants'])
        : {},
    autoCatchPolicy:
      obj.autoCatchPolicy && typeof obj.autoCatchPolicy === 'object'
        ? {
            ...fallback.autoCatchPolicy,
            ...(obj.autoCatchPolicy as Partial<GameSaveState['autoCatchPolicy']>),
          }
        : fallback.autoCatchPolicy,
    activityLogs: Array.isArray(obj.activityLogs)
      ? (obj.activityLogs as GameSaveState['activityLogs']).slice(0, 30)
      : fallback.activityLogs,
  };
}

export function extractPureSaveState(state: GameSaveState): GameSaveState {
  return {
    version: CURRENT_SAVE_VERSION,
    lastSavedAtMs: state.lastSavedAtMs,
    partyUids: state.partyUids,
    pokemonById: state.pokemonById,
    discoveredSpeciesIds: state.discoveredSpeciesIds,
    collectedSpecialIds: state.collectedSpecialIds,
    totalCapturedCount: state.totalCapturedCount,
    inventory: state.inventory,
    ecologyPoints: state.ecologyPoints,
    ecologyWarehouseExpansions: state.ecologyWarehouseExpansions,
    playerSkills: state.playerSkills,
    masteryById: state.masteryById,
    farmPlots: state.farmPlots,
    farmSupervisorUid: state.farmSupervisorUid,
    psychicSchools: state.psychicSchools,
    commissionBoard: state.commissionBoard,
    activeCommissions: state.activeCommissions,
    buildings: state.buildings,
    activeWorkSlots: state.activeWorkSlots,
    activeExpeditions: state.activeExpeditions,
    activeWorkshop: state.activeWorkshop,
    workshopAssistants: state.workshopAssistants,
    autoCatchPolicy: state.autoCatchPolicy,
    activityLogs: state.activityLogs,
  };
}

export function saveToLocalStorage(state: GameSaveState): void {
  try {
    const payload = JSON.stringify(extractPureSaveState(state));
    localStorage.setItem(SAVE_STORAGE_KEY, payload);
  } catch {
    // 忽略隐私模式或配额异常
  }
}

export function loadFromLocalStorage(nowMs = Date.now()): GameSaveState | null {
  try {
    const rawStr = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!rawStr) return null;
    return migrateSaveData(JSON.parse(rawStr), nowMs);
  } catch {
    return null;
  }
}

export function exportSaveToJson(state: GameSaveState): string {
  return JSON.stringify(extractPureSaveState(state), null, 2);
}

export function importSaveFromJson(
  jsonText: string,
  nowMs = Date.now(),
): GameSaveState | null {
  try {
    const parsed: unknown = JSON.parse(jsonText.trim());
    return migrateSaveData(parsed, nowMs);
  } catch {
    return null;
  }
}
