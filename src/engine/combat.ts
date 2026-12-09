import { ITEMS_REGISTRY } from '@/data/items';
import { SPECIES_REGISTRY } from '@/data/species';
import { getBestTypeAdvantage } from '@/data/typeChart';
import type { AutoCatchPolicy, PokemonInstance, PokemonType, QualityTier } from '@/types';
import { compareQualityTier, rollNewInnateTrait } from './xp';

export interface CombatantSpec {
  level: number;
  types: readonly PokemonType[];
}

/**
 * 计算探险小队（1~3只宝可梦）面对目标野生宝可梦的综合有效战力。
 * 核心设计原则（AGENTS.md 2.5）：能否击败野生宝可梦**严格只由等级和属性克制决定**（确定性判定，无随机数）。
 */
export function calculateSquadCombatPower(
  squad: readonly CombatantSpec[],
  wildTarget: CombatantSpec,
  explorationPowerBonusPct = 0,
): number {
  let totalPower = 0;
  for (const member of squad) {
    const typeMultiplier = getBestTypeAdvantage(member.types, wildTarget.types);
    totalPower += member.level * typeMultiplier;
  }
  const modified = totalPower * (1 + explorationPowerBonusPct / 100);
  return Number(modified.toFixed(2));
}

/**
 * 判定探险小队是否能击败野生宝可梦：
 * 小队综合有效战力 >= 野生宝可梦等级 即必定击败。
 */
export function canDefeatWildPokemon(
  squad: readonly CombatantSpec[],
  wildTarget: CombatantSpec,
  explorationPowerBonusPct = 0,
): boolean {
  if (squad.length === 0) return false;
  return (
    calculateSquadCombatPower(squad, wildTarget, explorationPowerBonusPct) >=
    wildTarget.level
  );
}

/**
 * 计算击败后的精灵球最终捕获成功率（范围 0.05 ~ 1.0）
 */
export function calculateCatchProbability(
  baseCatchRate: number,
  pokeballMultiplier: number,
  squadPower: number,
  wildLevel: number,
  catchRateBonusPct = 0,
): number {
  const powerBonus = squadPower >= wildLevel * 1.5 ? 1.15 : 1.0;
  const raw =
    baseCatchRate *
    pokeballMultiplier *
    powerBonus *
    (1 + catchRateBonusPct / 100);
  return Math.min(1, Math.max(0.03, Number(raw.toFixed(4))));
}

/**
 * 生成一只野生宝可梦个体实例（随机抽取 1 个物种先天特性与品级）
 */
export function createWildPokemonInstance(
  speciesId: string,
  level: number,
  uid: string,
  rng: () => number = Math.random,
): PokemonInstance | null {
  const species = SPECIES_REGISTRY[speciesId];
  if (!species) return null;

  const firstTrait = rollNewInnateTrait(speciesId, [], rng);

  return {
    uid,
    speciesId,
    level,
    exp: 0,
    currentSatiety: species.baseMaxSatiety,
    maxSatiety: species.baseMaxSatiety,
    innateTraits: firstTrait ? [firstTrait] : [],
    heldItemId: null,
    autoEatFoodId: 'berry_stew',
    autoEatThreshold: 0.3,
    activeBuffs: [],
    assignedSlotId: null,
  };
}

/**
 * 根据玩家配置的自动投球策略判定本次击败后是否投球尝试收服
 */
export function shouldAttemptAutoCatch(params: {
  policy: AutoCatchPolicy;
  wildSpeciesId: string;
  wildPrimaryTraitTier: QualityTier;
  discoveredSpeciesIds: readonly string[];
  collectedSpecialIds?: readonly string[];
  inventory: Readonly<Record<string, number>>;
  currentOwnedCount: number;
  maxTotalCapacity: number;
}): boolean {
  const {
    policy,
    wildSpeciesId,
    wildPrimaryTraitTier,
    discoveredSpeciesIds,
    collectedSpecialIds = [],
    inventory,
    currentOwnedCount,
    maxTotalCapacity,
  } = params;

  if (!policy.enabled || !policy.pokeballItemId) return false;

  const isCollectionOnly = Boolean(SPECIES_REGISTRY[wildSpeciesId]?.isCollectionOnly);
  if (isCollectionOnly) {
    // 已收录的特殊藏品不再消耗精灵球重复捕捉；未收录的藏品不占仓库容量
    if (collectedSpecialIds.includes(wildSpeciesId)) return false;
  } else {
    if (currentOwnedCount >= maxTotalCapacity) return false;
  }

  const ballDef = ITEMS_REGISTRY[policy.pokeballItemId];
  if (!ballDef || ballDef.category !== 'pokeball' || !ballDef.pokeball) return false;
  if ((inventory[policy.pokeballItemId] ?? 0) <= 0) return false;

  if (policy.onlyUncaughtSpecies && discoveredSpeciesIds.includes(wildSpeciesId)) {
    return false;
  }

  if (
    !isCollectionOnly &&
    compareQualityTier(wildPrimaryTraitTier, policy.minInnateTraitTier) < 0
  ) {
    return false;
  }

  return true;
}
