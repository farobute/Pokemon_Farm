import { create } from 'zustand';
import {
  BUILDINGS_REGISTRY,
  COMMISSIONS_REGISTRY,
  EXPLORATION_ZONES_REGISTRY,
  GATHERING_TASKS_REGISTRY,
  INNATE_TRAITS_REGISTRY,
  ITEMS_REGISTRY,
  PSYCHIC_SCHOOLS_REGISTRY,
  RECIPES_REGISTRY,
  SCAVENGING_SITES_REGISTRY,
  SPECIAL_COLLECTIONS_REGISTRY,
  SPECIES_REGISTRY,
} from '@/data';
import {
  advanceGameTick,
  applyExpGain,
  applyMasteryExpGain,
  calculateMasteryExpGain,
  calculatePassiveFarmPlotStats,
  calculateReleaseEcologyPoints,
  canPokemonPerformWork,
  ECOLOGY_WAREHOUSE_EXPANSION_STEP,
  evolvePokemonInstance,
  feedPokemonDish,
  generateCommissionBoard,
  getBuildingLevel,
  getEcologyWarehouseExpansionCost,
  getHighestInnateTraitTier,
  getMasteryEntry,
  getMaxActiveCommissions,
  getMaxFarmPlots,
  getMaxPartyCapacity,
  hasRequiredItems,
  MAX_PLAYER_SKILL_LEVEL,
  normalizeFarmPlots,
  simulateOfflineProgress,
} from '@/engine';
import type {
  AutoCatchPolicy,
  GameSaveState,
  OfflineProgressReport,
  WorkCategory,
  WorkshopCategory,
} from '@/types';
import { TIER_LABELS } from '@/utils/format';
import {
  createInitialGameState,
  exportSaveToJson,
  importSaveFromJson,
  loadFromLocalStorage,
  saveToLocalStorage,
} from './savePersistence';

export type NavTabId =
  | WorkCategory
  | 'party'
  | 'warehouse'
  | 'pokedex'
  | 'inventory';

/**
 * 内部辅助：将指定宝可梦从所有当前岗位（野外工作 / 农田 / 探险小队 / 工坊驻场）安全解绑
 */
function detachPokemonFromAllJobs(
  state: GameSaveState,
  pokemonUid: string,
): Pick<
  GameSaveState,
  | 'pokemonById'
  | 'activeWorkSlots'
  | 'activeExpeditions'
  | 'workshopAssistants'
  | 'farmSupervisorUid'
  | 'activeCommissions'
> {
  const pokemonById = { ...state.pokemonById };
  const activeWorkSlots = { ...state.activeWorkSlots };
  const activeExpeditions = { ...state.activeExpeditions };
  const workshopAssistants = { ...state.workshopAssistants };
  const farmSupervisorUid =
    state.farmSupervisorUid === pokemonUid ? null : state.farmSupervisorUid;
  const activeCommissions = state.activeCommissions.filter(
    (c) => c.assignedPokemonUid !== pokemonUid,
  );

  for (const [slotId, slot] of Object.entries(activeWorkSlots)) {
    if (slot.assignedPokemonUid === pokemonUid) {
      delete activeWorkSlots[slotId];
    }
  }

  for (const [expId, exp] of Object.entries(activeExpeditions)) {
    if (exp.squadPokemonUids.includes(pokemonUid)) {
      const nextSquad = exp.squadPokemonUids.filter((u) => u !== pokemonUid);
      if (nextSquad.length === 0) {
        delete activeExpeditions[expId];
      } else {
        activeExpeditions[expId] = { ...exp, squadPokemonUids: nextSquad };
      }
    }
  }

  for (const cat of ['cooking', 'crafting', 'construction'] as const) {
    if (workshopAssistants[cat] === pokemonUid) {
      delete workshopAssistants[cat];
    }
  }

  const target = pokemonById[pokemonUid];
  if (target && target.assignedSlotId !== null) {
    pokemonById[pokemonUid] = { ...target, assignedSlotId: null };
  }

  return {
    pokemonById,
    activeWorkSlots,
    activeExpeditions,
    workshopAssistants,
    farmSupervisorUid,
    activeCommissions,
  };
}

export interface GameStore extends GameSaveState {
  activeTab: NavTabId;
  offlineReport: OfflineProgressReport | null;
  hydrated: boolean;

  setActiveTab: (tab: NavTabId) => void;
  hydrateOnBoot: () => void;
  dismissOfflineReport: () => void;
  tick: (deltaMs: number, nowMs?: number) => void;
  saveNow: () => void;
  exportSave: () => string;
  importSave: (jsonText: string) => boolean;
  resetNewGame: () => void;

  // 野外生产与被动农田
  assignFieldTask: (pokemonUid: string, taskId: string) => void;
  stopWorkSlot: (slotId: string) => void;
  unassignPokemon: (pokemonUid: string) => void;
  plantFarmCrop: (plotIndex: number, cropTaskId: string | null) => void;
  harvestFarmPlot: (plotIndex: number, replant?: boolean) => void;
  harvestAllReadyPlots: () => void;
  setFarmSupervisor: (pokemonUid: string | null) => void;

  // 超能力共鸣词条洗练与升级
  rerollPsychicSlot: (schoolId: string, slotIndex: number) => void;
  upgradePsychicSlot: (schoolId: string, slotIndex: number) => void;

  // 野生宝可梦30分钟委托派遣与传说信标
  refreshCommissionBoard: () => void;
  acceptCommission: (offerId: string, courierUid: string) => void;
  cancelCommission: (commissionId: string) => void;
  activateLegendaryBeacon: () => void;

  // 无人区探险与自动投球
  startExpedition: (zoneId: string, squadPokemonUids: string[]) => void;
  stopExpedition: () => void;
  updateAutoCatchPolicy: (patch: Partial<AutoCatchPolicy>) => void;

  // 玩家工坊与基建
  startWorkshopRecipe: (recipeId: string, count: number | null) => void;
  startBuildingUpgrade: (buildingId: string) => void;
  stopWorkshop: () => void;
  setWorkshopAssistant: (category: WorkshopCategory, pokemonUid: string | null) => void;

  // 宝可梦养成、携带物、进食与进化
  feedPokemon: (pokemonUid: string, dishItemId: string) => void;
  setPokemonAutoEat: (
    pokemonUid: string,
    foodItemId: string | null,
    threshold: number,
  ) => void;
  setAllPartyAutoEat: (foodItemId: string | null, threshold: number) => void;
  equipHeldItem: (pokemonUid: string, itemId: string | null) => void;
  evolvePokemon: (pokemonUid: string) => void;

  // 主队编成、仓库放生与生态兑换
  moveToParty: (pokemonUid: string) => void;
  moveToWarehouse: (pokemonUid: string) => void;
  releasePokemon: (pokemonUid: string) => void;
  releaseWarehouseByTier: (tier: 'common' | 'uncommon' | 'rare') => void;
  redeemEcologyItem: (itemId: string) => void;
  expandWarehouseWithEcologyPoints: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...createInitialGameState(),
  activeTab: 'party',
  offlineReport: null,
  hydrated: false,

  setActiveTab: (tab) => set({ activeTab: tab }),

  hydrateOnBoot: () => {
    if (get().hydrated) return;
    const now = Date.now();
    const loaded = loadFromLocalStorage(now);
    if (!loaded) {
      set({ hydrated: true });
      return;
    }
    const elapsed = Math.max(0, now - loaded.lastSavedAtMs);
    const { nextState, report } = simulateOfflineProgress(loaded, elapsed, now);
    saveToLocalStorage(nextState);
    set({
      ...nextState,
      offlineReport: report,
      hydrated: true,
    });
  },

  dismissOfflineReport: () => set({ offlineReport: null }),

  tick: (deltaMs, nowMs = Date.now()) =>
    set((state) => advanceGameTick(state, deltaMs, nowMs)),

  saveNow: () => {
    const now = Date.now();
    set({ lastSavedAtMs: now });
    saveToLocalStorage(get());
  },

  exportSave: () => exportSaveToJson(get()),

  importSave: (jsonText) => {
    const now = Date.now();
    const imported = importSaveFromJson(jsonText, now);
    if (!imported) return false;
    saveToLocalStorage(imported);
    set({
      ...imported,
      lastSavedAtMs: now,
      offlineReport: null,
    });
    return true;
  },

  resetNewGame: () => {
    const fresh = createInitialGameState(Date.now());
    saveToLocalStorage(fresh);
    set({
      ...fresh,
      activeTab: 'party',
      offlineReport: null,
    });
  },

  assignFieldTask: (pokemonUid, taskId) =>
    set((state) => {
      const gatherTask = GATHERING_TASKS_REGISTRY[taskId];
      const psychicSchool = PSYCHIC_SCHOOLS_REGISTRY[taskId];
      const scavSite = SCAVENGING_SITES_REGISTRY[taskId];

      const category = gatherTask
        ? gatherTask.category
        : psychicSchool
          ? ('psychic' as const)
          : scavSite
            ? ('scavenging' as const)
            : null;
      const reqLevel =
        gatherTask?.requiredPlayerLevel ??
        psychicSchool?.requiredPlayerLevel ??
        scavSite?.requiredPlayerLevel ??
        1;

      const poke = state.pokemonById[pokemonUid];
      if (!category || category === 'farming' || !poke || !state.partyUids.includes(pokemonUid)) {
        return state;
      }
      if (!canPokemonPerformWork(poke, category)) return state;
      if (state.playerSkills[category].level < reqLevel) {
        return state;
      }

      const cleaned = detachPokemonFromAllJobs(state, pokemonUid);
      const activeWorkSlots = { ...cleaned.activeWorkSlots };
      const pokemonById = { ...cleaned.pokemonById };

      const slotId = `work:${pokemonUid}`;
      activeWorkSlots[slotId] = {
        slotId,
        category,
        taskId,
        assignedPokemonUid: pokemonUid,
        progressMs: 0,
        pausedReason: poke.currentSatiety <= 0 ? 'starving' : undefined,
      };

      pokemonById[pokemonUid] = {
        ...pokemonById[pokemonUid]!,
        assignedSlotId: slotId,
      };

      return {
        ...cleaned,
        pokemonById,
        activeWorkSlots,
      };
    }),

  plantFarmCrop: (plotIndex, cropTaskId) =>
    set((state) => {
      const maxPlots = getMaxFarmPlots(state.buildings);
      const plots = normalizeFarmPlots(state.farmPlots, maxPlots);
      if (plotIndex < 0 || plotIndex >= maxPlots) return state;

      if (cropTaskId !== null) {
        const task = GATHERING_TASKS_REGISTRY[cropTaskId];
        if (!task || task.category !== 'farming') return state;
        if (state.playerSkills.farming.level < task.requiredPlayerLevel) return state;
      }

      plots[plotIndex] = {
        plotIndex,
        cropTaskId,
        progressMs: 0,
        readyToHarvest: false,
      };
      return { farmPlots: plots };
    }),

  harvestFarmPlot: (plotIndex, replant = true) =>
    set((state) => {
      const plots = normalizeFarmPlots(state.farmPlots, getMaxFarmPlots(state.buildings));
      const plot = plots[plotIndex];
      if (!plot || !plot.cropTaskId || !plot.readyToHarvest) return state;

      const cropTask = GATHERING_TASKS_REGISTRY[plot.cropTaskId];
      if (!cropTask || cropTask.category !== 'farming') return state;

      const now = Date.now();
      const supervisor = state.farmSupervisorUid
        ? (state.pokemonById[state.farmSupervisorUid] ?? null)
        : null;
      const masteryEntry = getMasteryEntry(state.masteryById, cropTask.id);
      const stats = calculatePassiveFarmPlotStats(
        cropTask,
        supervisor,
        now,
        state.playerSkills.farming.level,
        masteryEntry.level,
        state.buildings,
      );

      const inventory = { ...state.inventory };
      for (const drop of cropTask.drops) {
        if (Math.random() <= drop.chance) {
          const span = Math.max(0, drop.maxQty - drop.minQty);
          let qty = drop.minQty + (span > 0 ? Math.floor(Math.random() * (span + 1)) : 0);
          qty = Math.max(1, Math.round(qty * stats.yieldMultiplier));
          if (stats.doubleDropChance > 0 && Math.random() < stats.doubleDropChance) {
            qty *= 2;
          }
          inventory[drop.itemId] = (inventory[drop.itemId] ?? 0) + qty;
        }
      }

      const fSkill = state.playerSkills.farming;
      const pExp = applyExpGain(
        fSkill.level,
        fSkill.exp,
        cropTask.playerExpReward * stats.playerExpMultiplier,
        MAX_PLAYER_SKILL_LEVEL,
      );
      const mGain = calculateMasteryExpGain(
        cropTask.baseDurationMs,
        stats.masteryExpBonusPct,
        masteryEntry.level,
      );
      const mRes = applyMasteryExpGain(state.masteryById, cropTask.id, mGain);

      plots[plotIndex] = {
        plotIndex,
        cropTaskId: replant ? cropTask.id : null,
        progressMs: 0,
        readyToHarvest: false,
      };

      return {
        farmPlots: plots,
        inventory,
        playerSkills: {
          ...state.playerSkills,
          farming: { ...fSkill, level: pExp.level, exp: pExp.exp },
        },
        masteryById: mRes.masteryById,
      };
    }),

  harvestAllReadyPlots: () => {
    const state = get();
    const plots = normalizeFarmPlots(state.farmPlots, getMaxFarmPlots(state.buildings));
    for (const plot of plots) {
      if (plot.readyToHarvest && plot.cropTaskId) {
        get().harvestFarmPlot(plot.plotIndex, true);
      }
    }
  },

  setFarmSupervisor: (pokemonUid) =>
    set((state) => {
      if (pokemonUid === null) {
        const oldUid = state.farmSupervisorUid;
        const pokemonById = { ...state.pokemonById };
        if (oldUid && pokemonById[oldUid]?.assignedSlotId === 'farm:supervisor') {
          pokemonById[oldUid] = { ...pokemonById[oldUid]!, assignedSlotId: null };
        }
        return { farmSupervisorUid: null, pokemonById };
      }

      const poke = state.pokemonById[pokemonUid];
      if (!poke || !state.partyUids.includes(pokemonUid)) return state;
      if (!canPokemonPerformWork(poke, 'farming')) return state;

      const cleaned = detachPokemonFromAllJobs(state, pokemonUid);
      const pokemonById = { ...cleaned.pokemonById };
      if (
        state.farmSupervisorUid &&
        state.farmSupervisorUid !== pokemonUid &&
        pokemonById[state.farmSupervisorUid]?.assignedSlotId === 'farm:supervisor'
      ) {
        pokemonById[state.farmSupervisorUid] = {
          ...pokemonById[state.farmSupervisorUid]!,
          assignedSlotId: null,
        };
      }

      pokemonById[pokemonUid] = {
        ...pokemonById[pokemonUid]!,
        assignedSlotId: 'farm:supervisor',
      };

      return {
        ...cleaned,
        pokemonById,
        farmSupervisorUid: pokemonUid,
      };
    }),

  rerollPsychicSlot: (schoolId, slotIndex) =>
    set((state) => {
      const school = PSYCHIC_SCHOOLS_REGISTRY[schoolId];
      const slotDef = school?.modifierSlots[slotIndex];
      if (!school || !slotDef) return state;

      const cost = slotDef.rerollShardCost;
      const have = state.inventory[school.shardItemId] ?? 0;
      if (have < cost) return state;

      const inventory = { ...state.inventory };
      if (have <= cost) {
        delete inventory[school.shardItemId];
      } else {
        inventory[school.shardItemId] = have - cost;
      }

      const r = Math.random();
      const rolledRank = r < 0.3 ? 1 : r < 0.6 ? 2 : r < 0.82 ? 3 : r < 0.94 ? 4 : 5;
      const existing = state.psychicSchools[schoolId] ?? {
        schoolId,
        slotRanks: [0, 0, 0],
      };
      const nextRanks = [...existing.slotRanks];
      while (nextRanks.length <= slotIndex) nextRanks.push(0);
      nextRanks[slotIndex] = rolledRank;

      return {
        inventory,
        psychicSchools: {
          ...state.psychicSchools,
          [schoolId]: { schoolId, slotRanks: nextRanks },
        },
      };
    }),

  upgradePsychicSlot: (schoolId, slotIndex) =>
    set((state) => {
      const school = PSYCHIC_SCHOOLS_REGISTRY[schoolId];
      const slotDef = school?.modifierSlots[slotIndex];
      if (!school || !slotDef) return state;

      const existing = state.psychicSchools[schoolId] ?? {
        schoolId,
        slotRanks: [0, 0, 0],
      };
      const currentRank = existing.slotRanks[slotIndex] ?? 0;
      if (currentRank >= 5) return state;

      const cost = slotDef.upgradeShardCost;
      const have = state.inventory[school.shardItemId] ?? 0;
      if (have < cost) return state;

      const inventory = { ...state.inventory };
      if (have <= cost) {
        delete inventory[school.shardItemId];
      } else {
        inventory[school.shardItemId] = have - cost;
      }

      const nextRanks = [...existing.slotRanks];
      while (nextRanks.length <= slotIndex) nextRanks.push(0);
      nextRanks[slotIndex] = currentRank + 1;

      return {
        inventory,
        psychicSchools: {
          ...state.psychicSchools,
          [schoolId]: { schoolId, slotRanks: nextRanks },
        },
      };
    }),

  refreshCommissionBoard: () =>
    set((state) => ({
      commissionBoard: generateCommissionBoard(
        state.playerSkills.commission.level,
        state.buildings,
        Date.now(),
      ),
    })),

  acceptCommission: (offerId, courierUid) =>
    set((state) => {
      const offer = state.commissionBoard.find((o) => o.offerId === offerId);
      const tpl = offer ? COMMISSIONS_REGISTRY[offer.templateId] : null;
      const courier = state.pokemonById[courierUid];
      if (!offer || !tpl || !courier || !state.partyUids.includes(courierUid)) {
        return state;
      }
      if (!canPokemonPerformWork(courier, 'commission')) return state;
      if (state.playerSkills.commission.level < tpl.requiredPlayerLevel) return state;
      if (state.activeCommissions.length >= getMaxActiveCommissions(state.buildings)) {
        return state;
      }
      if (!hasRequiredItems(state.inventory, tpl.requiredItems)) return state;

      // 扣除委托所需物资
      const inventory = { ...state.inventory };
      for (const req of tpl.requiredItems) {
        const next = (inventory[req.itemId] ?? 0) - req.quantity;
        if (next <= 0) {
          delete inventory[req.itemId];
        } else {
          inventory[req.itemId] = next;
        }
      }

      const cleaned = detachPokemonFromAllJobs(state, courierUid);
      const commissionId = `comm-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const pokemonById = {
        ...cleaned.pokemonById,
        [courierUid]: {
          ...cleaned.pokemonById[courierUid]!,
          assignedSlotId: `commission:${commissionId}`,
        },
      };

      const remainingBoard = state.commissionBoard.filter((o) => o.offerId !== offerId);
      const nextBoard =
        remainingBoard.length > 0
          ? remainingBoard
          : generateCommissionBoard(
              state.playerSkills.commission.level,
              state.buildings,
              Date.now(),
            );

      return {
        ...cleaned,
        inventory,
        pokemonById,
        commissionBoard: nextBoard,
        activeCommissions: [
          ...cleaned.activeCommissions,
          {
            commissionId,
            offerId: offer.offerId,
            templateId: tpl.id,
            assignedPokemonUid: courierUid,
            progressMs: 0,
          },
        ],
      };
    }),

  cancelCommission: (commissionId) =>
    set((state) => {
      const target = state.activeCommissions.find(
        (c) => c.commissionId === commissionId,
      );
      if (!target) return state;
      const pokemonById = { ...state.pokemonById };
      const p = pokemonById[target.assignedPokemonUid];
      if (p && p.assignedSlotId === `commission:${commissionId}`) {
        pokemonById[p.uid] = { ...p, assignedSlotId: null };
      }
      return {
        pokemonById,
        activeCommissions: state.activeCommissions.filter(
          (c) => c.commissionId !== commissionId,
        ),
      };
    }),

  activateLegendaryBeacon: () =>
    set((state) => {
      const have = state.inventory['legendary_beacon'] ?? 0;
      if (have <= 0) return state;

      const inventory = { ...state.inventory };
      if (have <= 1) {
        delete inventory['legendary_beacon'];
      } else {
        inventory['legendary_beacon'] = have - 1;
      }

      const uncollected = Object.keys(SPECIAL_COLLECTIONS_REGISTRY).filter(
        (id) => !state.collectedSpecialIds.includes(id),
      );
      const now = Date.now();

      if (uncollected.length === 0) {
        return {
          inventory,
          ecologyPoints: state.ecologyPoints + 50,
          activityLogs: [
            {
              id: `beacon-${now}`,
              timestampMs: now,
              kind: 'system' as const,
              message: '🌟 所有特殊藏品均已集齐！秘境传说信标共鸣转化为 +50 生态研究点数。',
            },
            ...state.activityLogs,
          ].slice(0, 30),
        };
      }

      const pickedId =
        uncollected[Math.min(uncollected.length - 1, Math.floor(Math.random() * uncollected.length))]!;
      const sp = SPECIES_REGISTRY[pickedId];
      const discovered = state.discoveredSpeciesIds.includes(pickedId)
        ? state.discoveredSpeciesIds
        : [...state.discoveredSpeciesIds, pickedId];

      return {
        inventory,
        collectedSpecialIds: [...state.collectedSpecialIds, pickedId],
        discoveredSpeciesIds: discovered,
        totalCapturedCount: state.totalCapturedCount + 1,
        activityLogs: [
          {
            id: `beacon-${now}`,
            timestampMs: now,
            kind: 'capture' as const,
            message: `🌟 秘境传说信标发出璀璨光芒！你成功感召并收录了特殊藏品【${sp?.name ?? pickedId}】！`,
          },
          ...state.activityLogs,
        ].slice(0, 30),
      };
    }),

  stopWorkSlot: (slotId) =>
    set((state) => {
      const slot = state.activeWorkSlots[slotId];
      if (!slot) return state;
      const activeWorkSlots = { ...state.activeWorkSlots };
      delete activeWorkSlots[slotId];
      const pokemonById = { ...state.pokemonById };
      const worker = pokemonById[slot.assignedPokemonUid];
      if (worker && worker.assignedSlotId === slotId) {
        pokemonById[worker.uid] = { ...worker, assignedSlotId: null };
      }
      return { activeWorkSlots, pokemonById };
    }),

  unassignPokemon: (pokemonUid) =>
    set((state) => detachPokemonFromAllJobs(state, pokemonUid)),

  startExpedition: (zoneId, squadPokemonUids) =>
    set((state) => {
      const zone = EXPLORATION_ZONES_REGISTRY[zoneId];
      if (!zone) return state;
      if (state.playerSkills.exploration.level < zone.requiredPlayerLevel) {
        return state;
      }
      const uniqueSquad = Array.from(new Set(squadPokemonUids))
        .filter((uid) => state.partyUids.includes(uid) && Boolean(state.pokemonById[uid]))
        .slice(0, 3);
      if (uniqueSquad.length === 0) return state;

      // 先释放旧探险队员
      let nextPartial: Pick<
        GameSaveState,
        'pokemonById' | 'activeWorkSlots' | 'activeExpeditions' | 'workshopAssistants'
      > = {
        pokemonById: { ...state.pokemonById },
        activeWorkSlots: { ...state.activeWorkSlots },
        activeExpeditions: { ...state.activeExpeditions },
        workshopAssistants: { ...state.workshopAssistants },
      };

      const oldExp = nextPartial.activeExpeditions['main'];
      if (oldExp) {
        for (const oldUid of oldExp.squadPokemonUids) {
          const p = nextPartial.pokemonById[oldUid];
          if (p && p.assignedSlotId === 'expedition:main') {
            nextPartial.pokemonById[oldUid] = { ...p, assignedSlotId: null };
          }
        }
        delete nextPartial.activeExpeditions['main'];
      }

      for (const uid of uniqueSquad) {
        nextPartial = detachPokemonFromAllJobs(
          { ...state, ...nextPartial },
          uid,
        );
      }

      for (const uid of uniqueSquad) {
        const p = nextPartial.pokemonById[uid];
        if (p) {
          nextPartial.pokemonById[uid] = { ...p, assignedSlotId: 'expedition:main' };
        }
      }

      nextPartial.activeExpeditions['main'] = {
        slotId: 'main',
        zoneId,
        squadPokemonUids: uniqueSquad,
        progressMs: 0,
      };

      return nextPartial;
    }),

  stopExpedition: () =>
    set((state) => {
      const exp = state.activeExpeditions['main'];
      if (!exp) return state;
      const pokemonById = { ...state.pokemonById };
      for (const uid of exp.squadPokemonUids) {
        const p = pokemonById[uid];
        if (p && p.assignedSlotId === 'expedition:main') {
          pokemonById[uid] = { ...p, assignedSlotId: null };
        }
      }
      const activeExpeditions = { ...state.activeExpeditions };
      delete activeExpeditions['main'];
      return { pokemonById, activeExpeditions };
    }),

  updateAutoCatchPolicy: (patch) =>
    set((state) => ({
      autoCatchPolicy: { ...state.autoCatchPolicy, ...patch },
    })),

  startWorkshopRecipe: (recipeId, count) =>
    set((state) => {
      const recipe = RECIPES_REGISTRY[recipeId];
      if (!recipe) return state;
      if (state.playerSkills[recipe.category].level < recipe.requiredPlayerLevel) {
        return state;
      }
      if (recipe.requiredBuildingId) {
        const bLv = getBuildingLevel(state.buildings, recipe.requiredBuildingId);
        if (bLv < (recipe.requiredBuildingLevel ?? 1)) return state;
      }
      if (!hasRequiredItems(state.inventory, recipe.inputs)) return state;

      return {
        activeWorkshop: {
          category: recipe.category,
          targetId: recipe.id,
          progressMs: 0,
          remainingCount: count,
        },
      };
    }),

  startBuildingUpgrade: (buildingId) =>
    set((state) => {
      const bDef = BUILDINGS_REGISTRY[buildingId];
      if (!bDef) return state;
      if (state.playerSkills.construction.level < bDef.requiredConstructionLevel) {
        return state;
      }
      const curLv = getBuildingLevel(state.buildings, buildingId);
      const costs = bDef.costsByLevel[curLv];
      if (curLv >= bDef.maxLevel || !costs || !hasRequiredItems(state.inventory, costs)) {
        return state;
      }
      return {
        activeWorkshop: {
          category: 'construction',
          targetId: buildingId,
          progressMs: 0,
          remainingCount: 1,
        },
      };
    }),

  stopWorkshop: () => set({ activeWorkshop: null }),

  setWorkshopAssistant: (category, pokemonUid) =>
    set((state) => {
      if (pokemonUid === null) {
        const prevUid = state.workshopAssistants[category];
        const workshopAssistants = { ...state.workshopAssistants };
        delete workshopAssistants[category];
        const pokemonById = { ...state.pokemonById };
        if (prevUid && pokemonById[prevUid]?.assignedSlotId === `assist:${category}`) {
          pokemonById[prevUid] = { ...pokemonById[prevUid]!, assignedSlotId: null };
        }
        return { workshopAssistants, pokemonById };
      }

      const poke = state.pokemonById[pokemonUid];
      if (
        !poke ||
        !state.partyUids.includes(pokemonUid) ||
        !canPokemonPerformWork(poke, category)
      ) {
        return state;
      }

      const cleaned = detachPokemonFromAllJobs(state, pokemonUid);
      const workshopAssistants = { ...cleaned.workshopAssistants };
      const pokemonById = { ...cleaned.pokemonById };

      const oldAssist = workshopAssistants[category];
      if (oldAssist && pokemonById[oldAssist]) {
        pokemonById[oldAssist] = { ...pokemonById[oldAssist]!, assignedSlotId: null };
      }

      workshopAssistants[category] = pokemonUid;
      pokemonById[pokemonUid] = {
        ...pokemonById[pokemonUid]!,
        assignedSlotId: `assist:${category}`,
      };

      return {
        ...cleaned,
        workshopAssistants,
        pokemonById,
      };
    }),

  feedPokemon: (pokemonUid, dishItemId) =>
    set((state) => {
      const poke = state.pokemonById[pokemonUid];
      if (!poke) return state;
      const res = feedPokemonDish(poke, state.inventory, dishItemId, Date.now());
      if (!res.fed) return state;
      return {
        pokemonById: { ...state.pokemonById, [pokemonUid]: res.pokemon },
        inventory: res.inventory,
      };
    }),

  setPokemonAutoEat: (pokemonUid, foodItemId, threshold) =>
    set((state) => {
      const poke = state.pokemonById[pokemonUid];
      if (!poke) return state;
      return {
        pokemonById: {
          ...state.pokemonById,
          [pokemonUid]: {
            ...poke,
            autoEatFoodId: foodItemId,
            autoEatThreshold: Math.min(0.8, Math.max(0.1, threshold)),
          },
        },
      };
    }),

  setAllPartyAutoEat: (foodItemId, threshold) =>
    set((state) => {
      const clampedThreshold = Math.min(0.8, Math.max(0.1, threshold));
      const pokemonById = { ...state.pokemonById };
      for (const uid of state.partyUids) {
        const poke = pokemonById[uid];
        if (!poke) continue;
        pokemonById[uid] = {
          ...poke,
          autoEatFoodId: foodItemId,
          autoEatThreshold: clampedThreshold,
        };
      }
      return { pokemonById };
    }),

  equipHeldItem: (pokemonUid, itemId) =>
    set((state) => {
      const poke = state.pokemonById[pokemonUid];
      if (!poke) return state;

      const inventory = { ...state.inventory };

      // 卸下原有携带物归还背包
      if (poke.heldItemId) {
        inventory[poke.heldItemId] = (inventory[poke.heldItemId] ?? 0) + 1;
      }

      if (itemId === null) {
        return {
          inventory,
          pokemonById: {
            ...state.pokemonById,
            [pokemonUid]: { ...poke, heldItemId: null },
          },
        };
      }

      const itemDef = ITEMS_REGISTRY[itemId];
      if (!itemDef || itemDef.category !== 'held_item' || (inventory[itemId] ?? 0) <= 0) {
        return state;
      }

      const nextCount = (inventory[itemId] ?? 0) - 1;
      if (nextCount <= 0) {
        delete inventory[itemId];
      } else {
        inventory[itemId] = nextCount;
      }

      return {
        inventory,
        pokemonById: {
          ...state.pokemonById,
          [pokemonUid]: { ...poke, heldItemId: itemId },
        },
      };
    }),

  evolvePokemon: (pokemonUid) =>
    set((state) => {
      const poke = state.pokemonById[pokemonUid];
      if (!poke) return state;
      const oldSpecies = SPECIES_REGISTRY[poke.speciesId];
      const res = evolvePokemonInstance(poke);
      if (!res) return state;

      const newSpecies = SPECIES_REGISTRY[res.evolved.speciesId];
      const discovered = state.discoveredSpeciesIds.includes(res.evolved.speciesId)
        ? state.discoveredSpeciesIds
        : [...state.discoveredSpeciesIds, res.evolved.speciesId];

      const traitText = res.awakenedTrait
        ? `并觉醒了新先天特性【${INNATE_TRAITS_REGISTRY[res.awakenedTrait.traitId]?.name ?? res.awakenedTrait.traitId}（${TIER_LABELS[res.awakenedTrait.tier]}）】`
        : '';

      const now = Date.now();
      return {
        pokemonById: { ...state.pokemonById, [pokemonUid]: res.evolved },
        discoveredSpeciesIds: discovered,
        activityLogs: [
          {
            id: `evo-${now}-${pokemonUid}`,
            timestampMs: now,
            kind: 'evolution' as const,
            message: `恭喜！${oldSpecies?.name ?? poke.speciesId} 进化成了 ${newSpecies?.name ?? res.evolved.speciesId} ${traitText}！`,
          },
          ...state.activityLogs,
        ].slice(0, 30),
      };
    }),

  moveToParty: (pokemonUid) =>
    set((state) => {
      if (state.partyUids.includes(pokemonUid) || !state.pokemonById[pokemonUid]) {
        return state;
      }
      const maxParty = getMaxPartyCapacity(state.buildings);
      if (state.partyUids.length >= maxParty) return state;
      return {
        partyUids: [...state.partyUids, pokemonUid],
      };
    }),

  moveToWarehouse: (pokemonUid) =>
    set((state) => {
      // 主队至少保留 1 只宝可梦，防止空队死锁
      if (!state.partyUids.includes(pokemonUid) || state.partyUids.length <= 1) {
        return state;
      }
      const cleaned = detachPokemonFromAllJobs(state, pokemonUid);
      return {
        ...cleaned,
        partyUids: state.partyUids.filter((u) => u !== pokemonUid),
      };
    }),

  releasePokemon: (pokemonUid) =>
    set((state) => {
      const poke = state.pokemonById[pokemonUid];
      // 仅允许放生在仓库中的个体，且玩家总持有宝可梦至少保留 1 只
      if (
        !poke ||
        state.partyUids.includes(pokemonUid) ||
        Object.keys(state.pokemonById).length <= 1
      ) {
        return state;
      }

      const inventory = { ...state.inventory };
      if (poke.heldItemId) {
        inventory[poke.heldItemId] = (inventory[poke.heldItemId] ?? 0) + 1;
      }

      const gainedPts = calculateReleaseEcologyPoints(poke);
      const pokemonById = { ...state.pokemonById };
      delete pokemonById[pokemonUid];

      const spName = SPECIES_REGISTRY[poke.speciesId]?.name ?? poke.speciesId;
      const now = Date.now();

      return {
        pokemonById,
        inventory,
        ecologyPoints: state.ecologyPoints + gainedPts,
        activityLogs: [
          {
            id: `rel-${now}-${pokemonUid}`,
            timestampMs: now,
            kind: 'system' as const,
            message: `将 Lv.${poke.level} ${spName} 放归自然保护区，获得 +${gainedPts} 生态研究点数。`,
          },
          ...state.activityLogs,
        ].slice(0, 30),
      };
    }),

  releaseWarehouseByTier: (tier) =>
    set((state) => {
      const partySet = new Set(state.partyUids);
      const targets = Object.values(state.pokemonById).filter(
        (p) => !partySet.has(p.uid) && getHighestInnateTraitTier(p) === tier,
      );
      if (targets.length === 0) return state;

      const pokemonById = { ...state.pokemonById };
      const inventory = { ...state.inventory };
      let totalGainedPts = 0;

      for (const poke of targets) {
        if (Object.keys(pokemonById).length <= 1) break;
        if (poke.heldItemId) {
          inventory[poke.heldItemId] = (inventory[poke.heldItemId] ?? 0) + 1;
        }
        totalGainedPts += calculateReleaseEcologyPoints(poke);
        delete pokemonById[poke.uid];
      }

      const now = Date.now();
      return {
        pokemonById,
        inventory,
        ecologyPoints: state.ecologyPoints + totalGainedPts,
        activityLogs: [
          {
            id: `rel-batch-${now}-${tier}`,
            timestampMs: now,
            kind: 'system' as const,
            message: `批量放归 ${targets.length} 只【${TIER_LABELS[tier]}】词条宝可梦至自然保护区，共获得 +${totalGainedPts} 生态研究点数。`,
          },
          ...state.activityLogs,
        ].slice(0, 30),
      };
    }),

  redeemEcologyItem: (itemId) =>
    set((state) => {
      const item = ITEMS_REGISTRY[itemId];
      const cost = item?.ecologyExchangeCost;
      if (!item || !cost || state.ecologyPoints < cost) return state;

      return {
        ecologyPoints: state.ecologyPoints - cost,
        inventory: {
          ...state.inventory,
          [itemId]: (state.inventory[itemId] ?? 0) + 1,
        },
      };
    }),

  expandWarehouseWithEcologyPoints: () =>
    set((state) => {
      const cost = getEcologyWarehouseExpansionCost(
        state.ecologyWarehouseExpansions,
      );
      if (state.ecologyPoints < cost) return state;

      const nextExpansions = state.ecologyWarehouseExpansions + 1;
      const now = Date.now();
      return {
        ecologyPoints: state.ecologyPoints - cost,
        ecologyWarehouseExpansions: nextExpansions,
        activityLogs: [
          {
            id: `wh-exp-${now}-${nextExpansions}`,
            timestampMs: now,
            kind: 'system' as const,
            message: `消耗 ${cost} 生态点数扩建了自然仓库（+${ECOLOGY_WAREHOUSE_EXPANSION_STEP} 席位，累计生态扩建 ${nextExpansions} 次）。`,
          },
          ...state.activityLogs,
        ].slice(0, 30),
      };
    }),
}));
