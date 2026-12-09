import { SPECIES_REGISTRY } from '@/data/species';
import type { InnateTraitInstance, PokemonInstance, QualityTier } from '@/types';

export const MAX_POKEMON_LEVEL = 100;
export const MAX_PLAYER_SKILL_LEVEL = 99;

export const QUALITY_TIER_ORDER: readonly QualityTier[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
];

const TIER_RANK: Readonly<Record<QualityTier, number>> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

export function compareQualityTier(a: QualityTier, b: QualityTier): number {
  return TIER_RANK[a] - TIER_RANK[b];
}

/**
 * 获取宝可梦个体所拥有的最高先天特性品级
 */
export function getHighestInnateTraitTier(pokemon: PokemonInstance): QualityTier {
  return pokemon.innateTraits.reduce<QualityTier>(
    (best, t) => (compareQualityTier(t.tier, best) > 0 ? t.tier : best),
    'common',
  );
}

/**
 * 计算从当前等级升到下一级所需的经验值（平滑指数曲线）
 * Lv.1 -> 2 需 45 EXP，Lv.15 -> 16 需 2282 EXP，Lv.35 -> 36 需 7788 EXP
 */
export function getRequiredExpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(45 * Math.pow(safeLevel, 1.45));
}

/**
 * 纯函数经验累加与连续升级结算
 */
export function applyExpGain(
  currentLevel: number,
  currentExp: number,
  gainedExp: number,
  maxLevel: number,
): { level: number; exp: number; levelsGained: number } {
  if (gainedExp <= 0 || currentLevel >= maxLevel) {
    return {
      level: Math.min(currentLevel, maxLevel),
      exp: currentLevel >= maxLevel ? 0 : currentExp,
      levelsGained: 0,
    };
  }

  let level = currentLevel;
  let exp = currentExp + Math.round(gainedExp);
  let levelsGained = 0;

  while (level < maxLevel) {
    const req = getRequiredExpForNextLevel(level);
    if (exp < req) break;
    exp -= req;
    level += 1;
    levelsGained += 1;
  }

  if (level >= maxLevel) {
    exp = 0;
  }

  return { level, exp, levelsGained };
}

/**
 * 按权重抽取特性品级：
 * common 42% | uncommon 28% | rare 17% | epic 9% | legendary 4%
 */
export function rollRandomQualityTier(rng: () => number = Math.random): QualityTier {
  const r = rng();
  if (r < 0.42) return 'common';
  if (r < 0.7) return 'uncommon';
  if (r < 0.87) return 'rare';
  if (r < 0.96) return 'epic';
  return 'legendary';
}

/**
 * 从目标物种的先天特性池中抽取 1 个新特性（优先抽取尚未拥有的词条）
 */
export function rollNewInnateTrait(
  speciesId: string,
  existingTraits: readonly InnateTraitInstance[],
  rng: () => number = Math.random,
): InnateTraitInstance | null {
  const species = SPECIES_REGISTRY[speciesId];
  if (!species || species.innateTraitPool.length === 0) return null;

  const ownedIds = new Set(existingTraits.map((t) => t.traitId));
  const unownedPool = species.innateTraitPool.filter((id) => !ownedIds.has(id));
  const candidatePool = unownedPool.length > 0 ? unownedPool : species.innateTraitPool;

  const idx = Math.min(
    candidatePool.length - 1,
    Math.floor(rng() * candidatePool.length),
  );
  const pickedId = candidatePool[idx];
  if (!pickedId) return null;

  return {
    traitId: pickedId,
    tier: rollRandomQualityTier(rng),
  };
}

/**
 * 检查宝可梦当前可满足的进化目标物种 ID（若不可进化则返回 null）
 */
export function getAvailableEvolutionTarget(pokemon: PokemonInstance): string | null {
  const species = SPECIES_REGISTRY[pokemon.speciesId];
  if (!species) return null;
  for (const rule of species.evolutions) {
    if (pokemon.level >= rule.requiredLevel && SPECIES_REGISTRY[rule.targetSpeciesId]) {
      return rule.targetSpeciesId;
    }
  }
  return null;
}

/**
 * 执行宝可梦进化：
 * 1. 变更为目标进化物种
 * 2. 提升最大饱食度上限并同步恢复增量饱食度
 * 3. 额外觉醒 1 个新的先天特性（符合 AGENTS.md 2.3 规范）
 */
export function evolvePokemonInstance(
  pokemon: PokemonInstance,
  rng: () => number = Math.random,
): { evolved: PokemonInstance; awakenedTrait: InnateTraitInstance | null } | null {
  const targetSpeciesId = getAvailableEvolutionTarget(pokemon);
  if (!targetSpeciesId) return null;

  const targetSpecies = SPECIES_REGISTRY[targetSpeciesId];
  if (!targetSpecies) return null;

  const newMaxSatiety = Math.max(pokemon.maxSatiety, targetSpecies.baseMaxSatiety);
  const satietyDelta = Math.max(0, newMaxSatiety - pokemon.maxSatiety);
  const awakenedTrait = rollNewInnateTrait(targetSpeciesId, pokemon.innateTraits, rng);

  const evolved: PokemonInstance = {
    ...pokemon,
    speciesId: targetSpeciesId,
    maxSatiety: newMaxSatiety,
    currentSatiety: Math.min(newMaxSatiety, pokemon.currentSatiety + satietyDelta),
    innateTraits: awakenedTrait
      ? [...pokemon.innateTraits, awakenedTrait]
      : [...pokemon.innateTraits],
  };

  return { evolved, awakenedTrait };
}

/**
 * 计算在仓库放生宝可梦可换取的生态研究点数
 */
export function calculateReleaseEcologyPoints(pokemon: PokemonInstance): number {
  const tierValue: Readonly<Record<QualityTier, number>> = {
    common: 5,
    uncommon: 10,
    rare: 20,
    epic: 36,
    legendary: 65,
  };
  const traitScore = pokemon.innateTraits.reduce(
    (sum, t) => sum + tierValue[t.tier],
    0,
  );
  return Math.max(5, traitScore + Math.floor(pokemon.level * 1.5));
}
