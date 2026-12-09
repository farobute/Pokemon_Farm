import type {
  FieldWorkCategory,
  QualityTier,
  WorkCategory,
  WorkshopCategory,
} from './pokemon';

/** 单条目独立专精状态（Lv.1~99，无公共专精池） */
export interface MasteryEntryState {
  level: number;
  exp: number;
}

/** 玩家农场主自身技能状态（决定配方、区域、建筑与全局效率加成） */
export interface PlayerSkillState {
  category: WorkCategory;
  level: number;
  exp: number;
}

/** 掉落表条目 */
export interface DropTableEntry {
  readonly itemId: string;
  readonly minQty: number;
  readonly maxQty: number;
  readonly chance: number; // 0~1
}

/** 生产类工作任务节点（采集/伐木/采矿/钓鱼/种植作物） */
export interface GatheringTaskDefinition {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly description: string;
  readonly category: FieldWorkCategory;
  readonly requiredPlayerLevel: number;
  readonly baseDurationMs: number;
  readonly satietyCostPerAction: number;
  readonly pokemonExpReward: number;
  readonly playerExpReward: number;
  readonly drops: readonly DropTableEntry[];
}

/** 探险区域野生宝可梦遭遇配置 */
export interface WildEncounterEntry {
  readonly speciesId: string;
  readonly minLevel: number;
  readonly maxLevel: number;
  readonly weight: number;
  readonly baseCatchRate: number; // 0~1 基础捕获率
}

/** 探险区域定义 */
export interface ExplorationZoneDefinition {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly description: string;
  readonly requiredPlayerLevel: number;
  readonly cycleDurationMs: number;
  readonly satietyCostPerCycle: number;
  readonly pokemonExpReward: number;
  readonly playerExpReward: number;
  readonly bonusDrops: readonly DropTableEntry[];
  readonly encounters: readonly WildEncounterEntry[];
}

/** 探险自动投球策略 */
export interface AutoCatchPolicy {
  enabled: boolean;
  pokeballItemId: string | null;
  onlyUncaughtSpecies: boolean;
  minInnateTraitTier: QualityTier;
}

/** 运行时活跃野外工作槽位（单个宝可梦驻守的采集/伐木/采矿/钓鱼/超能力/拾荒任务） */
export interface ActiveWorkSlot {
  slotId: string;
  category: FieldWorkCategory;
  taskId: string;
  assignedPokemonUid: string;
  plotIndex?: number;
  progressMs: number;
  /** 拾荒失败触发的短暂惊扰冷却剩余毫秒数 */
  stunRemainingMs?: number;
  pausedReason?: 'starving';
}

/** 超能力流派词条增益类型 */
export type PsychicModifierType =
  | 'global_speed_pct'
  | 'global_double_drop_pct'
  | 'exploration_power_pct'
  | 'mastery_exp_pct'
  | 'catch_rate_pct';

/** 超能力流派静态定义（参考 Melvor 占星） */
export interface PsychicSchoolDefinition {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly description: string;
  readonly requiredPlayerLevel: number;
  readonly baseDurationMs: number;
  readonly satietyCostPerAction: number;
  readonly pokemonExpReward: number;
  readonly playerExpReward: number;
  readonly shardItemId: string;
  readonly shardQtyRange: readonly [number, number];
  readonly modifierSlots: readonly {
    readonly slotIndex: number;
    readonly type: PsychicModifierType;
    readonly label: string;
    readonly valuePerRank: number; // 每档数值（共 1~5 档）
    readonly rerollShardCost: number;
    readonly upgradeShardCost: number;
  }[];
}

/** 运行时超能力流派词条档位状态 */
export interface PsychicSchoolState {
  schoolId: string;
  /** 每个词条槽位当前已解锁/洗练的档位（0 表示未解锁，1~5 表示已激活档位） */
  slotRanks: number[];
}

/** 拾荒聚落静态定义（参考 Melvor 偷窃） */
export interface ScavengingSiteDefinition {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly description: string;
  readonly requiredPlayerLevel: number;
  readonly baseDurationMs: number;
  readonly baseSuccessRate: number; // 0~1 基础成功率
  readonly stunDurationMs: number;  // 失败惊扰冷却毫秒数
  readonly satietyCostPerAction: number;
  readonly pokemonExpReward: number;
  readonly playerExpReward: number;
  readonly drops: readonly DropTableEntry[];
  readonly uniqueLoot: readonly DropTableEntry[]; // 极低概率独有神物
}

/** 被动农田梯田地块运行时状态（长周期生长 + 可选单园艺主管自动收获续种） */
export interface FarmPlotState {
  plotIndex: number;
  cropTaskId: string | null;
  progressMs: number;
  readyToHarvest: boolean;
}

/** 运行时活跃探险小队（1~3只主队宝可梦组队） */
export interface ActiveExpeditionState {
  slotId: string;
  zoneId: string;
  squadPokemonUids: string[];
  progressMs: number;
  pausedReason?: 'starving';
}

/** 玩家工坊与基建当前排队任务（加工 / 烹饪 / 建造，由玩家直接推进，可受驻场宝可梦加速） */
export interface ActiveWorkshopTask {
  category: WorkshopCategory;
  /** 加工/烹饪时为 recipeId，建造时为 buildingId */
  targetId: string;
  progressMs: number;
  /** 剩余制作次数（null 表示无限循环直至材料耗尽；建造固定为 1） */
  remainingCount: number | null;
}

/** 委托品级 */
export type CommissionTier = 'common' | 'rare' | 'urgent';

/** 野生宝可梦委托模板定义（约30分钟长周期派遣） */
export interface CommissionTemplateDefinition {
  readonly id: string;
  readonly title: string;
  readonly requesterName: string;
  readonly icon: string;
  readonly description: string;
  readonly tier: CommissionTier;
  readonly requiredPlayerLevel: number;
  readonly baseDurationMs: number; // 约 25~35 分钟
  readonly satietyCost: number;
  readonly requiredItems: readonly { readonly itemId: string; readonly quantity: number }[];
  readonly rewardEcologyPoints: number;
  readonly rewardPlayerExp: number;
  readonly rewardPokemonExp: number;
  readonly rewardItems: readonly DropTableEntry[];
}

/** 委托板上生成的待接取委托实例 */
export interface CommissionOffer {
  offerId: string;
  templateId: string;
  tier: CommissionTier;
  createdAtMs: number;
}

/** 正在执行的委托派遣状态 */
export interface ActiveCommissionState {
  commissionId: string;
  offerId: string;
  templateId: string;
  assignedPokemonUid: string;
  progressMs: number;
  pausedReason?: 'starving';
}

/** 近期农场动态日志条目 */
export interface ActivityLogEntry {
  id: string;
  timestampMs: number;
  kind: 'capture' | 'evolution' | 'battle' | 'craft' | 'levelup' | 'system';
  message: string;
}
