import type { QualityTier, TraitEffect } from './pokemon';

export type ItemCategory = 'material' | 'pokeball' | 'held_item' | 'dish';

/** 后天特性（由携带道具赋予，受道具品级影响） */
export interface HeldTraitEffect {
  readonly name: string;
  readonly description: string;
  readonly effect: TraitEffect;
}

/** 精灵球捕获属性 */
export interface PokeballSpec {
  readonly catchPowerMultiplier: number;
}

/** 料理食用效果（三类效果可单一或组合） */
export interface DishSpec {
  readonly satietyRestore: number;
  readonly expGain?: number;
  readonly innateTraitBuff?: {
    readonly multiplier: number;
    readonly durationMs: number;
  };
}

/** 静态物品定义 */
export interface ItemDefinition {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly category: ItemCategory;
  readonly tier: QualityTier;
  readonly description: string;
  /** 若配置该值，可在生态研究中心用放生获得的生态点数兑换 */
  readonly ecologyExchangeCost?: number;
  readonly pokeball?: PokeballSpec;
  readonly heldTrait?: HeldTraitEffect;
  readonly dish?: DishSpec;
}

/** 加工 / 烹饪 / 建造通用配方消耗项 */
export interface ItemStack {
  readonly itemId: string;
  readonly quantity: number;
}

/** 制造与烹饪配方定义 */
export interface CraftingRecipe {
  readonly id: string;
  readonly name: string;
  readonly category: 'cooking' | 'crafting';
  readonly requiredPlayerLevel: number;
  readonly requiredBuildingId?: string;
  readonly requiredBuildingLevel?: number;
  readonly durationMs: number;
  readonly inputs: readonly ItemStack[];
  readonly output: ItemStack;
  readonly playerExpReward: number;
  readonly assistantPokemonExpReward: number;
}
