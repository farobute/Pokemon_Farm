import type { ItemStack } from './item';

export type BuildingEffectType =
  | 'party_slot_capacity'     // 扩充主队宝可梦携带上限（基础 3 -> 最高 6）
  | 'farm_plot_capacity'      // 扩充农田种植地块上限（基础 1 -> 最高 5）
  | 'warehouse_capacity'      // 扩充宝可梦仓库容量上限（基础 25 -> 最高 125）
  | 'unlock_crafting_tier'    // 解锁高阶道具加工配方与工坊基础加速
  | 'unlock_cooking_tier'     // 解锁高阶料理配方与厨房基础加速
  | 'commission_capacity'     // 扩充委托板容量与委托派遣槽位/速度
  | 'global_work_speed_pct';  // 全局生产工作速度加成 (%)

export interface BuildingDefinition {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly description: string;
  readonly maxLevel: number;
  readonly requiredConstructionLevel: number;
  readonly baseBuildDurationMs: number;
  /** 按目标等级（index 0 对应升至 Lv.1）配置建造材料消耗 */
  readonly costsByLevel: readonly (readonly ItemStack[])[];
  readonly playerExpPerLevel: number;
  readonly effectType: BuildingEffectType;
  readonly effectValuePerLevel: number;
}

export interface BuildingState {
  buildingId: string;
  level: number;
}
