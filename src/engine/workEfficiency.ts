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
import { getMasteryBonuses } from './mastery';

export interface ComputedWorkStats {
  effectiveDurationMs: number;
  doubleDropChance: number;
  effectiveSatietyCost: number;
  expMultiplier: number;
  speedBonusPct: number;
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
  activeTraitMultiplier: number;
} {
  const activeTraitMultiplier = pokemon.activeBuffs
    .filter((b) => b.expiresAtMs > nowMs)
    .reduce((max, b) => Math.max(max, b.innateTraitMultiplier), 1);

  let speedPct = 0;
  let doubleDropChance = 0;
  let satietyReducePct = 0;
  let expGainPct = 0;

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
      }
    }
  }

  return {
    speedPct,
    doubleDropChance: Math.min(0.95, doubleDropChance),
    satietyReducePct: Math.min(75, satietyReducePct),
    expGainPct,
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
): ComputedWorkStats {
  const mods = collectPokemonTraitModifiers(pokemon, category, nowMs);
  const mastery = getMasteryBonuses(masteryLevel);

  const pokemonLevelSpeed = (pokemon.level - 1) * 1.2;
  const playerSkillSpeed = (playerSkillLevel - 1) * 1.5;
  const buildingGlobalSpeed = getGlobalBuildingSpeedBonusPct(buildings);

  const speedBonusPct = Number(
    (
      pokemonLevelSpeed +
      playerSkillSpeed +
      buildingGlobalSpeed +
      mods.speedPct +
      mastery.speedBonusPct
    ).toFixed(1),
  );

  const effectiveDurationMs = Math.max(
    500,
    Math.round(baseDurationMs / (1 + speedBonusPct / 100)),
  );

  const effectiveSatietyCost = Math.max(
    0.5,
    Number((baseSatietyCost * (1 - mods.satietyReducePct / 100)).toFixed(2)),
  );

  return {
    effectiveDurationMs,
    doubleDropChance: Number(
      Math.min(0.95, mods.doubleDropChance + mastery.doubleDropChance).toFixed(4),
    ),
    effectiveSatietyCost,
    expMultiplier: Number((1 + mods.expGainPct / 100).toFixed(3)),
    speedBonusPct,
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
): {
  effectiveDurationMs: number;
  doubleOutputChance: number;
  speedBonusPct: number;
  activeAssistant: PokemonInstance | null;
} {
  const playerLevel = state.playerSkills[category]?.level ?? 1;
  const mastery = getMasteryBonuses(masteryLevel);
  let speedBonusPct =
    (playerLevel - 1) * 1.5 +
    getGlobalBuildingSpeedBonusPct(state.buildings) +
    mastery.speedBonusPct;

  if (category === 'crafting') {
    const lv = getBuildingLevel(state.buildings, 'crafting_workshop');
    speedBonusPct += lv * (BUILDINGS_REGISTRY['crafting_workshop']?.effectValuePerLevel ?? 10);
  } else if (category === 'cooking') {
    const lv = getBuildingLevel(state.buildings, 'gourmet_kitchen');
    speedBonusPct += lv * (BUILDINGS_REGISTRY['gourmet_kitchen']?.effectValuePerLevel ?? 10);
  }

  let doubleOutputChance = category === 'construction' ? 0 : mastery.doubleDropChance;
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
    activeAssistant,
  };
}
