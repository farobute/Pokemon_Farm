import { STARTER_INNATE_TRAITS, STARTER_ITEMS_REGISTRY } from '@/data/starterRegistry';
import type { PokemonInstance, WorkCategory } from '@/types';

/**
 * 计算单只宝可梦在指定工作下的实际耗时与双倍产出率（汇总先天特性、限时料理Buff与携带道具后天特性）
 */
export function calculatePokemonWorkStats(
  pokemon: PokemonInstance,
  category: WorkCategory,
  baseDurationMs: number,
  nowMs: number,
): { effectiveDurationMs: number; doubleDropChance: number } {
  // 计算当前仍有效的料理先天特性放大倍率（取最高生效值）
  const activeMultiplier = pokemon.activeBuffs
    .filter((b) => b.expiresAtMs > nowMs)
    .reduce((max, b) => Math.max(max, b.innateTraitMultiplier), 1);

  let speedBonusPct = (pokemon.level - 1) * 1.0; // 每升1级基础工作速度 +1%
  let doubleDropChance = 0;

  // 1. 先天特性汇总
  for (const instance of pokemon.innateTraits) {
    const def = STARTER_INNATE_TRAITS[instance.traitId];
    if (!def) continue;
    if (def.effect.targetWork && def.effect.targetWork !== category) continue;

    const rawVal = def.effect.valueByTier[instance.tier] * activeMultiplier;
    if (def.effect.modifier === 'work_speed_pct') {
      speedBonusPct += rawVal;
    } else if (def.effect.modifier === 'double_drop_chance') {
      doubleDropChance += rawVal;
    }
  }

  // 2. 携带道具赋予的后天特性汇总
  if (pokemon.heldItemId) {
    const heldItem = STARTER_ITEMS_REGISTRY[pokemon.heldItemId];
    const heldEffect = heldItem?.heldTrait?.effect;
    if (heldEffect && (!heldEffect.targetWork || heldEffect.targetWork === category)) {
      const val = heldEffect.valueByTier[heldItem.tier];
      if (heldEffect.modifier === 'work_speed_pct') {
        speedBonusPct += val;
      } else if (heldEffect.modifier === 'double_drop_chance') {
        doubleDropChance += val;
      }
    }
  }

  const effectiveDurationMs = Math.max(
    500,
    Math.round(baseDurationMs / (1 + speedBonusPct / 100)),
  );

  return {
    effectiveDurationMs,
    doubleDropChance: Math.min(1, Number(doubleDropChance.toFixed(4))),
  };
}
