import type { PokemonType, WorkCategory } from '@/types';

/**
 * 属性 -> 默认可参与的生产工作映射表
 * （探险面向所有属性开放；具体物种也可在图鉴定义中覆盖或追加特化工作）
 */
export const TYPE_WORK_AFFINITY: Record<PokemonType, readonly WorkCategory[]> = {
  grass: ['farming', 'foraging', 'woodcutting'],
  fire: ['cooking', 'crafting'],
  water: ['fishing', 'farming'],
  electric: ['crafting', 'fishing'],
  fighting: ['woodcutting', 'mining', 'construction'],
  rock: ['mining', 'construction'],
  ground: ['farming', 'mining', 'construction'],
  steel: ['mining', 'crafting', 'construction'],
  bug: ['foraging', 'farming', 'woodcutting'],
  flying: ['foraging'],
  normal: ['foraging', 'construction'],
  poison: ['foraging', 'farming'],
  psychic: ['cooking', 'crafting'],
  fairy: ['foraging', 'cooking'],
  ice: ['fishing', 'cooking'],
  ghost: ['foraging'],
  dark: ['foraging', 'woodcutting'],
  dragon: ['woodcutting', 'mining'],
};

/**
 * 18属性攻击克制简表（仅记录非 1.0 倍率项；缺省视为 1.0）
 * 注意：在本作探险简化规则中，免疫（原作0倍）在战力判定中按 0.25 倍劣势系数折算，避免高等级完全无法击败低等级幽灵/地面等极端死锁，或鼓励多属性组队。
 */
const SUPER_EFFECTIVE: Partial<Record<PokemonType, readonly PokemonType[]>> = {
  normal: [],
  fire: ['grass', 'ice', 'bug', 'steel'],
  water: ['fire', 'ground', 'rock'],
  grass: ['water', 'ground', 'rock'],
  electric: ['water', 'flying'],
  ice: ['grass', 'ground', 'flying', 'dragon'],
  fighting: ['normal', 'ice', 'rock', 'dark', 'steel'],
  poison: ['grass', 'fairy'],
  ground: ['fire', 'electric', 'poison', 'rock', 'steel'],
  flying: ['grass', 'fighting', 'bug'],
  psychic: ['fighting', 'poison'],
  bug: ['grass', 'psychic', 'dark'],
  rock: ['fire', 'ice', 'flying', 'bug'],
  ghost: ['psychic', 'ghost'],
  dragon: ['dragon'],
  dark: ['psychic', 'ghost'],
  steel: ['ice', 'rock', 'fairy'],
  fairy: ['fighting', 'dragon', 'dark'],
};

const NOT_VERY_EFFECTIVE: Partial<Record<PokemonType, readonly PokemonType[]>> = {
  normal: ['rock', 'steel', 'ghost'],
  fire: ['fire', 'water', 'rock', 'dragon'],
  water: ['water', 'grass', 'dragon'],
  grass: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'],
  electric: ['electric', 'grass', 'dragon', 'ground'],
  ice: ['fire', 'water', 'ice', 'steel'],
  fighting: ['poison', 'flying', 'psychic', 'bug', 'fairy', 'ghost'],
  poison: ['poison', 'ground', 'rock', 'ghost', 'steel'],
  ground: ['grass', 'bug', 'flying'],
  flying: ['electric', 'rock', 'steel'],
  psychic: ['psychic', 'steel', 'dark'],
  bug: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'],
  rock: ['fighting', 'ground', 'steel'],
  ghost: ['dark', 'normal'],
  dragon: ['steel', 'fairy'],
  dark: ['fighting', 'dark', 'fairy'],
  steel: ['fire', 'water', 'electric', 'steel'],
  fairy: ['fire', 'poison', 'steel'],
};

/**
 * 计算进攻方单一属性对防守方（单/双属性）的克制倍率
 */
export function getSingleTypeMultiplier(
  attackType: PokemonType,
  defenderTypes: readonly PokemonType[],
): number {
  let multiplier = 1;
  for (const defType of defenderTypes) {
    if (SUPER_EFFECTIVE[attackType]?.includes(defType)) {
      multiplier *= 1.5;
    } else if (NOT_VERY_EFFECTIVE[attackType]?.includes(defType)) {
      multiplier *= 0.67;
    }
  }
  return Number(multiplier.toFixed(3));
}

/**
 * 计算进攻宝可梦（可拥有双属性，取最优本系克制）对野生宝可梦的属性克制系数
 */
export function getBestTypeAdvantage(
  attackerTypes: readonly PokemonType[],
  defenderTypes: readonly PokemonType[],
): number {
  return Math.max(
    ...attackerTypes.map((atkType) => getSingleTypeMultiplier(atkType, defenderTypes)),
  );
}
