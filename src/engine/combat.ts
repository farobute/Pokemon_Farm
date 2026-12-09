import { getBestTypeAdvantage } from '@/data/typeChart';
import type { PokemonType } from '@/types';

export interface CombatantSpec {
  level: number;
  types: readonly PokemonType[];
}

/**
 * 计算探险小队（1~3只宝可梦）面对目标野生宝可梦的综合有效战力。
 * 核心设计原则：能否击败野生宝可梦**只由等级和属性克制决定**（确定性判定，无乱数翻车）。
 */
export function calculateSquadCombatPower(
  squad: readonly CombatantSpec[],
  wildTarget: CombatantSpec,
): number {
  let totalPower = 0;
  for (const member of squad) {
    const typeMultiplier = getBestTypeAdvantage(member.types, wildTarget.types);
    totalPower += member.level * typeMultiplier;
  }
  return Number(totalPower.toFixed(2));
}

/**
 * 判定探险小队是否能击败野生宝可梦：
 * 小队综合有效战力 >= 野生宝可梦等级 即必定击败。
 */
export function canDefeatWildPokemon(
  squad: readonly CombatantSpec[],
  wildTarget: CombatantSpec,
): boolean {
  if (squad.length === 0) return false;
  return calculateSquadCombatPower(squad, wildTarget) >= wildTarget.level;
}

/**
 * 计算击败后的精灵球最终捕获成功率（范围 0.05 ~ 1.0）
 */
export function calculateCatchProbability(
  baseCatchRate: number,
  pokeballMultiplier: number,
  squadPower: number,
  wildLevel: number,
): number {
  const powerBonus = squadPower >= wildLevel * 1.5 ? 1.15 : 1.0;
  const raw = baseCatchRate * pokeballMultiplier * powerBonus;
  return Math.min(1, Math.max(0.05, Number(raw.toFixed(4))));
}
