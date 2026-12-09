import type { ItemStack } from './item';

export type BuildingEffectType =
  | 'unlock_recipe_tier'
  | 'farm_plot_capacity'
  | 'warehouse_capacity'
  | 'party_slot_capacity'
  | 'global_work_speed_pct';

export interface BuildingDefinition {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  requiredConstructionLevel: number;
  baseBuildDurationMs: number;
  /** 按目标等级计算建造材料消耗（等级从1开始） */
  costsByLevel: readonly (readonly ItemStack[])[];
  effectType: BuildingEffectType;
  effectValuePerLevel: number;
}

export interface BuildingState {
  buildingId: string;
  level: number;
}
