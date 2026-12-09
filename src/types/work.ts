import type { QualityTier, WorkCategory } from './pokemon';

/** 玩家农场主自身技能状态（决定配方、区域、建筑与队伍加成） */
export interface PlayerSkillState {
  category: WorkCategory;
  level: number;
  exp: number;
}

/** 生产类工作任务节点（采集/伐木/采矿/钓鱼/种植作物） */
export interface GatheringTaskDefinition {
  id: string;
  name: string;
  category: Exclude<WorkCategory, 'exploration' | 'cooking' | 'crafting' | 'construction'>;
  requiredPlayerLevel: number;
  baseDurationMs: number;
  satietyCostPerAction: number;
  pokemonExpReward: number;
  playerExpReward: number;
  drops: readonly {
    itemId: string;
    minQty: number;
    maxQty: number;
    chance: number; // 0~1
  }[];
}

/** 探险区域野生宝可梦遭遇配置 */
export interface WildEncounterEntry {
  speciesId: string;
  minLevel: number;
  maxLevel: number;
  weight: number;
  baseCatchRate: number; // 0~1 基础捕获率
}

/** 探险区域定义 */
export interface ExplorationZoneDefinition {
  id: string;
  name: string;
  description: string;
  requiredPlayerLevel: number;
  cycleDurationMs: number;
  satietyCostPerCycle: number;
  encounters: readonly WildEncounterEntry[];
}

/** 探险自动投球策略 */
export interface AutoCatchPolicy {
  enabled: boolean;
  pokeballItemId: string | null;
  onlyUncaughtSpecies: boolean;
  minInnateTraitTier: QualityTier;
}

/** 运行时活跃工作槽位（单个宝可梦驻守的生产任务） */
export interface ActiveWorkSlot {
  slotId: string;
  category: WorkCategory;
  taskId: string;
  assignedPokemonUid: string;
  progressMs: number;
  pausedReason?: 'starving' | 'missing_inputs' | 'warehouse_full';
}

/** 运行时活跃探险小队（1~3只队伍宝可梦组队） */
export interface ActiveExpeditionState {
  slotId: string;
  zoneId: string;
  squadPokemonUids: string[]; // 1 ~ 3 只来自主队的宝可梦
  progressMs: number;
  autoCatchPolicy: AutoCatchPolicy;
  pausedReason?: 'starving';
}
