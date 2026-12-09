import type { QualityTier, TraitEffect } from './pokemon';

export type ItemCategory = 'material' | 'pokeball' | 'held_item' | 'dish';

/** 后天特性（由携带道具赋予，受道具品级影响） */
export interface HeldTraitEffect {
  name: string;
  description: string;
  effect: TraitEffect;
}

/** 精灵球捕获属性 */
export interface PokeballSpec {
  catchPowerMultiplier: number;
}

/** 料理食用效果（三类效果可单一或组合） */
export interface DishSpec {
  satietyRestore: number;
  expGain?: number;
  innateTraitBuff?: {
    multiplier: number;
    durationMs: number;
  };
}

/** 静态物品定义 */
export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  tier: QualityTier;
  description: string;
  pokeball?: PokeballSpec;
  heldTrait?: HeldTraitEffect;
  dish?: DishSpec;
}

/** 加工 / 烹饪 / 建造通用配方消耗项 */
export interface ItemStack {
  itemId: string;
  quantity: number;
}

/** 制造与烹饪配方定义 */
export interface CraftingRecipe {
  id: string;
  name: string;
  category: 'cooking' | 'crafting';
  requiredPlayerLevel: number;
  requiredBuildingId?: string;
  durationMs: number;
  inputs: readonly ItemStack[];
  output: ItemStack;
  playerExpReward: number;
}
