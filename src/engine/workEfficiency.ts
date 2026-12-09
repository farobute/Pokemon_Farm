import { BUILDINGS_REGISTRY } from '@/data/buildings';
import { ITEMS_REGISTRY } from '@/data/items';
import { SPECIES_REGISTRY } from '@/data/species';
import { INNATE_TRAITS_REGISTRY } from '@/data/traits';
import type {
  BuildingState,
  GameSaveState,
  PokemonInstance,
  WorkCategory,
  WorkshopCategory,
} from '@/types';
import { getBuildingLevel, getGlobalBuildingSpeedBonusPct } from './capacity';
import type { GlobalBonusSummary } from './globalBonuses';
import { getMasteryBonuses } from './mastery';

export interface WorkEncounterTrigger {
  chance: number;
  speciesIds: readonly string[];
}

export interface ComputedWorkStats {
  effectiveDurationMs: number;
  doubleDropChance: number;
  effectiveSatietyCost: number;
  expMultiplier: number;
  playerExpMultiplier: number;
  speedBonusPct: number;
  masteryExpBonusPct: number;
  workEncounters: WorkEncounterTrigger[];
}

/**
 * 校验宝可梦物种是否具备参与某项工作（或工坊协助）的适性
 */
export function canPokemonPerformWork(
  pokemon: PokemonInstance,
  category: WorkCategory,
): boolean {
  const species = SPECIES_REGISTRY[pokemon.speciesId];
  if (!species) return false;
  return species.workCapabilities.includes(category);
}

/**
 * 汇总宝可梦自身先天特性（含限时料理放大倍率）+ 携带道具后天特性在目标工作下的修正值
 */
export function collectPokemonTraitModifiers(
  pokemon: PokemonInstance,
  category: WorkCategory,
  nowMs: number,
): {
  speedPct: number;
  doubleDropChance: number;
  satietyReducePct: number;
  expGainPct: number;
  masteryExpBonusPct: number;
  workEncounters: WorkEncounterTrigger[];
  activeTraitMultiplier: number;
} {
  const activeTraitMultiplier = pokemon.activeBuffs
    .filter((b) => b.expiresAtMs > nowMs)
    .reduce((max, b) => Math.max(max, b.innateTraitMultiplier), 1);

  let speedPct = 0;
  let doubleDropChance = 0;
  let satietyReducePct = 0;
  let expGainPct = 0;
  let masteryExpBonusPct = 0;
  const workEncounters: WorkEncounterTrigger[] = [];

  // 1. 先天特性（受限时料理 Buff 倍率放大）
  for (const instance of pokemon.innateTraits) {
    const def = INNATE_TRAITS_REGISTRY[instance.traitId];
    if (!def) continue;
    if (def.effect.targetWork && def.effect.targetWork !== category) continue;

    const val = def.effect.valueByTier[instance.tier] * activeTraitMultiplier;
    switch (def.effect.modifier) {
      case 'work_speed_pct':
        speedPct += val;
        break;
      case 'double_drop_chance':
        doubleDropChance += val;
        break;
      case 'satiety_cost_reduce':
        satietyReducePct += val;
        break;
      case 'exp_gain_pct':
        expGainPct += val;
        break;
      case 'mastery_exp_pct':
        masteryExpBonusPct += val;
        break;
      case 'work_speed_and_double_drop': {
        speedPct += val;
        const secVal =
          (def.effect.secondaryValueByTier?.[instance.tier] ?? 0) *
          activeTraitMultiplier;
        doubleDropChance += secVal;
        break;
      }
      case 'work_encounter_capture': {
        const pool = def.effect.encounterSpeciesIds;
        if (pool && pool.length > 0) {
          workEncounters.push({
            chance: Math.min(0.5, val),
            speciesIds: pool,
          });
        }
        break;
      }
    }
  }

  // 2. 携带道具后天特性
  if (pokemon.heldItemId) {
    const item = ITEMS_REGISTRY[pokemon.heldItemId];
    const effect = item?.heldTrait?.effect;
    if (item && effect && (!effect.targetWork || effect.targetWork === category)) {
      const val = effect.valueByTier[item.tier];
      switch (effect.modifier) {
        case 'work_speed_pct':
          speedPct += val;
          break;
        case 'double_drop_chance':
          doubleDropChance += val;
          break;
        case 'satiety_cost_reduce':
          satietyReducePct += val;
          break;
        case 'exp_gain_pct':
          expGainPct += val;
          break;
        case 'mastery_exp_pct':
          masteryExpBonusPct += val;
          break;
        case 'work_speed_and_double_drop': {
          speedPct += val;
          doubleDropChance += effect.secondaryValueByTier?.[item.tier] ?? 0;
          break;
        }
        case 'work_encounter_capture': {
          const pool = effect.encounterSpeciesIds;
          if (pool && pool.length > 0) {
            workEncounters.push({
              chance: Math.min(0.5, val),
              speciesIds: pool,
            });
          }
          break;
        }
      }
    }
  }

  return {
    speedPct,
    doubleDropChance: Math.min(0.95, doubleDropChance),
    satietyReducePct: Math.min(75, satietyReducePct),
    expGainPct,
    masteryExpBonusPct,
    workEncounters,
    activeTraitMultiplier,
  };
}

/**
 * 计算单只宝可梦在野外工作 / 探险下的综合效率参数
 */
export function calculatePokemonWorkStats(
  pokemon: PokemonInstance,
  category: WorkCategory,
  baseDurationMs: number,
  baseSatietyCost: number,
  nowMs: number,
  playerSkillLevel = 1,
  buildings: Readonly<Record<string, BuildingState>> = {},
  masteryLevel = 1,
  globalBonuses?: GlobalBonusSummary,
): ComputedWorkStats {
  const mods = collectPokemonTraitModifiers(pokemon, category, nowMs);
  const mastery = getMasteryBonuses(masteryLevel);

  const pokemonLevelSpeed = (pokemon.level - 1) * 1.2;
  const playerSkillSpeed = (playerSkillLevel - 1) * 1.5;
  const buildingGlobalSpeed = getGlobalBuildingSpeedBonusPct(buildings);
  const globalSpeed = globalBonuses?.speedBonusPct ?? 0;

  const speedBonusPct = Number(
    (
      pokemonLevelSpeed +
      playerSkillSpeed +
      buildingGlobalSpeed +
      mods.speedPct +
      mastery.speedBonusPct +
      globalSpeed
    ).toFixed(1),
  );

  const effectiveDurationMs = Math.max(
    500,
    Math.round(baseDurationMs / (1 + speedBonusPct / 100)),
  );

  const totalSatietyReduce = Math.min(
    80,
    mods.satietyReducePct + (globalBonuses?.satietyCostReducePct ?? 0),
  );
  const effectiveSatietyCost = Math.max(
    0.5,
    Number((baseSatietyCost * (1 - totalSatietyReduce / 100)).toFixed(2)),
  );

  const masteryExpMult = 1 + mastery.workExpBonusPct / 100;

  return {
    effectiveDurationMs,
    doubleDropChance: Number(
      Math.min(
        0.95,
        mods.doubleDropChance +
          mastery.doubleDropChance +
          (globalBonuses?.doubleDropChance ?? 0),
      ).toFixed(4),
    ),
    effectiveSatietyCost,
    expMultiplier: Number(((1 + mods.expGainPct / 100) * masteryExpMult).toFixed(3)),
    playerExpMultiplier: Number(masteryExpMult.toFixed(3)),
    speedBonusPct,
    masteryExpBonusPct:
      mods.masteryExpBonusPct + (globalBonuses?.masteryExpBonusPct ?? 0),
    workEncounters: mods.workEncounters,
  };
}

/**
 * 计算玩家工坊（加工 / 烹饪 / 建造）在可选驻场宝可梦协助下的实际耗时与双倍产出概率
 */
export function calculateWorkshopStats(
  state: Pick<
    GameSaveState,
    'playerSkills' | 'buildings' | 'workshopAssistants' | 'pokemonById' | 'partyUids'
  >,
  category: WorkshopCategory,
  baseDurationMs: number,
  nowMs: number,
  masteryLevel = 1,
  globalBonuses?: GlobalBonusSummary,
): {
  effectiveDurationMs: number;
  doubleOutputChance: number;
  speedBonusPct: number;
  masteryExpBonusPct: number;
  workExpMultiplier: number;
  activeAssistant: PokemonInstance | null;
} {
  const playerLevel = state.playerSkills[category]?.level ?? 1;
  const mastery = getMasteryBonuses(masteryLevel);
  let speedBonusPct =
    (playerLevel - 1) * 1.5 +
    getGlobalBuildingSpeedBonusPct(state.buildings) +
    mastery.speedBonusPct +
    (globalBonuses?.speedBonusPct ?? 0);

  if (category === 'crafting') {
    const lv = getBuildingLevel(state.buildings, 'crafting_workshop');
    speedBonusPct += lv * (BUILDINGS_REGISTRY['crafting_workshop']?.effectValuePerLevel ?? 10);
  } else if (category === 'cooking') {
    const lv = getBuildingLevel(state.buildings, 'gourmet_kitchen');
    speedBonusPct += lv * (BUILDINGS_REGISTRY['gourmet_kitchen']?.effectValuePerLevel ?? 10);
  }

  let doubleOutputChance =
    category === 'construction'
      ? 0
      : mastery.doubleDropChance + (globalBonuses?.doubleDropChance ?? 0);
  let masteryExpBonusPct = globalBonuses?.masteryExpBonusPct ?? 0;
  let activeAssistant: PokemonInstance | null = null;

  const assistantUid = state.workshopAssistants[category];
  if (assistantUid && state.partyUids.includes(assistantUid)) {
    const candidate = state.pokemonById[assistantUid];
    if (
      candidate &&
      candidate.currentSatiety > 0 &&
      canPokemonPerformWork(candidate, category)
    ) {
      activeAssistant = candidate;
      const mods = collectPokemonTraitModifiers(candidate, category, nowMs);
      // 驻场宝可梦提供基础 15% + 等级*1.2% 协助加速，并叠加其对应特性加成
      speedBonusPct += 15 + candidate.level * 1.2 + mods.speedPct;
      masteryExpBonusPct += mods.masteryExpBonusPct;
      if (category !== 'construction') {
        doubleOutputChance = Math.min(0.85, doubleOutputChance + 0.05 + mods.doubleDropChance);
      }
    }
  }

  const effectiveDurationMs = Math.max(
    500,
    Math.round(baseDurationMs / (1 + speedBonusPct / 100)),
  );

  return {
    effectiveDurationMs,
    doubleOutputChance: Number(doubleOutputChance.toFixed(4)),
    speedBonusPct: Number(speedBonusPct.toFixed(1)),
    masteryExpBonusPct,
    workExpMultiplier: Number((1 + mastery.workExpBonusPct / 100).toFixed(3)),
    activeAssistant,
  };
}
