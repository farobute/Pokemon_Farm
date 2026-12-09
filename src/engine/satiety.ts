import { ITEMS_REGISTRY } from '@/data/items';
import type { PokemonInstance } from '@/types';
import { applyExpGain, MAX_POKEMON_LEVEL } from './xp';

/**
 * 清理已过期的限时料理 Buff
 */
export function pruneExpiredBuffs(
  pokemon: PokemonInstance,
  nowMs: number,
): PokemonInstance {
  if (pokemon.activeBuffs.length === 0) return pokemon;
  const valid = pokemon.activeBuffs.filter((b) => b.expiresAtMs > nowMs);
  if (valid.length === pokemon.activeBuffs.length) return pokemon;
  return { ...pokemon, activeBuffs: valid };
}

/**
 * 手动或自动向指定宝可梦投喂 1 份料理：
 * 支持回复饱食度、赋予/刷新先天特性倍率 Buff、以及直接增加宝可梦经验升级。
 */
export function feedPokemonDish(
  pokemon: PokemonInstance,
  inventory: Readonly<Record<string, number>>,
  dishItemId: string,
  nowMs: number,
): {
  fed: boolean;
  pokemon: PokemonInstance;
  inventory: Record<string, number>;
  levelsGained: number;
} {
  const available = inventory[dishItemId] ?? 0;
  const itemDef = ITEMS_REGISTRY[dishItemId];
  if (available <= 0 || !itemDef || itemDef.category !== 'dish' || !itemDef.dish) {
    return {
      fed: false,
      pokemon: pruneExpiredBuffs(pokemon, nowMs),
      inventory: { ...inventory },
      levelsGained: 0,
    };
  }

  const dish = itemDef.dish;
  const cleaned = pruneExpiredBuffs(pokemon, nowMs);

  // 若仅为纯饱食料理且饱食度已满，不浪费食物
  const hasExtraEffect = Boolean(dish.expGain || dish.innateTraitBuff);
  if (!hasExtraEffect && cleaned.currentSatiety >= cleaned.maxSatiety) {
    return {
      fed: false,
      pokemon: cleaned,
      inventory: { ...inventory },
      levelsGained: 0,
    };
  }

  const nextInventory = { ...inventory };
  if (available <= 1) {
    delete nextInventory[dishItemId];
  } else {
    nextInventory[dishItemId] = available - 1;
  }

  const nextSatiety = Math.min(
    cleaned.maxSatiety,
    cleaned.currentSatiety + dish.satietyRestore,
  );

  let nextLevel = cleaned.level;
  let nextExp = cleaned.exp;
  let levelsGained = 0;

  if (dish.expGain && dish.expGain > 0) {
    const expResult = applyExpGain(
      cleaned.level,
      cleaned.exp,
      dish.expGain,
      MAX_POKEMON_LEVEL,
    );
    nextLevel = expResult.level;
    nextExp = expResult.exp;
    levelsGained = expResult.levelsGained;
  }

  let nextBuffs = cleaned.activeBuffs;
  if (dish.innateTraitBuff) {
    const expiresAtMs = nowMs + dish.innateTraitBuff.durationMs;
    nextBuffs = [
      ...cleaned.activeBuffs.filter((b) => b.sourceItemId !== dishItemId),
      {
        sourceItemId: dishItemId,
        innateTraitMultiplier: dish.innateTraitBuff.multiplier,
        expiresAtMs,
      },
    ];
  }

  return {
    fed: true,
    pokemon: {
      ...cleaned,
      level: nextLevel,
      exp: nextExp,
      currentSatiety: nextSatiety,
      activeBuffs: nextBuffs,
    },
    inventory: nextInventory,
    levelsGained,
  };
}

/**
 * 检查自动进食阈值并在需要且库存充足时自动进食
 */
export function tryAutoEat(
  pokemon: PokemonInstance,
  inventory: Readonly<Record<string, number>>,
  nowMs: number,
): { pokemon: PokemonInstance; inventory: Record<string, number> } {
  let currentPokemon = pruneExpiredBuffs(pokemon, nowMs);
  let currentInventory = { ...inventory };

  const foodId = currentPokemon.autoEatFoodId;
  if (!foodId) {
    return { pokemon: currentPokemon, inventory: currentInventory };
  }

  // 安全上限循环（防止极小恢复食物死循环）
  for (let guard = 0; guard < 10; guard++) {
    const ratio =
      currentPokemon.maxSatiety > 0
        ? currentPokemon.currentSatiety / currentPokemon.maxSatiety
        : 1;
    if (ratio > currentPokemon.autoEatThreshold && currentPokemon.currentSatiety > 0) {
      break;
    }
    if (currentPokemon.currentSatiety >= currentPokemon.maxSatiety) {
      break;
    }
    const res = feedPokemonDish(currentPokemon, currentInventory, foodId, nowMs);
    if (!res.fed) break;
    currentPokemon = res.pokemon;
    currentInventory = res.inventory;
  }

  return { pokemon: currentPokemon, inventory: currentInventory };
}

/**
 * 扣除工作/探险动作的饱食度并联动触发自动进食
 */
export function deductSatietyWithAutoEat(
  pokemon: PokemonInstance,
  inventory: Readonly<Record<string, number>>,
  satietyCost: number,
  nowMs: number,
): {
  pokemon: PokemonInstance;
  inventory: Record<string, number>;
  isStarving: boolean;
} {
  // 先尝试进食（以防刚恢复口粮但处于低饱食）
  const pre = tryAutoEat(pokemon, inventory, nowMs);
  const afterDeduct: PokemonInstance = {
    ...pre.pokemon,
    currentSatiety: Math.max(0, Number((pre.pokemon.currentSatiety - satietyCost).toFixed(2))),
  };
  const post = tryAutoEat(afterDeduct, pre.inventory, nowMs);

  return {
    pokemon: post.pokemon,
    inventory: post.inventory,
    isStarving: post.pokemon.currentSatiety <= 0,
  };
}
