import type {
  BuildingState,
  PokemonInstance,
  ScavengingSiteDefinition,
} from '@/types';
import type { GlobalBonusSummary } from './globalBonuses';
import { calculatePokemonWorkStats } from './workEfficiency';

export interface ScavengingComputedStats {
  effectiveDurationMs: number;
  successRate: number;
  doubleDropChance: number;
  effectiveSatietyCost: number;
  expMultiplier: number;
  playerExpMultiplier: number;
  masteryExpBonusPct: number;
  speedBonusPct: number;
}

/**
 * 计算拾荒寻宝的耗时、成功率（受农场主技能、条目专精、宝可梦等级及全局加成影响）与双倍掉落率
 */
export function calculateScavengingStats(
  site: ScavengingSiteDefinition,
  worker: PokemonInstance,
  nowMs: number,
  scavengingSkillLevel = 1,
  masteryLevel = 1,
  buildings: Readonly<Record<string, BuildingState>> = {},
  globalBonuses?: GlobalBonusSummary,
): ScavengingComputedStats {
  const baseStats = calculatePokemonWorkStats(
    worker,
    'scavenging',
    site.baseDurationMs,
    site.satietyCostPerAction,
    nowMs,
    scavengingSkillLevel,
    buildings,
    masteryLevel,
    globalBonuses,
  );

  const skillBonus = (scavengingSkillLevel - 1) * 0.004;
  const masteryBonus = (masteryLevel - 1) * 0.003;
  const pokemonBonus = (worker.level - 1) * 0.002;
  const successRate = Math.min(
    0.95,
    Math.max(
      0.15,
      Number((site.baseSuccessRate + skillBonus + masteryBonus + pokemonBonus).toFixed(4)),
    ),
  );

  return {
    effectiveDurationMs: baseStats.effectiveDurationMs,
    successRate,
    doubleDropChance: baseStats.doubleDropChance,
    effectiveSatietyCost: baseStats.effectiveSatietyCost,
    expMultiplier: baseStats.expMultiplier,
    playerExpMultiplier: baseStats.playerExpMultiplier,
    masteryExpBonusPct: baseStats.masteryExpBonusPct,
    speedBonusPct: baseStats.speedBonusPct,
  };
}
