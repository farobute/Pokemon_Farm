import type { BuildingState } from './building';
import type { PokemonInstance, WorkCategory, WorkshopCategory } from './pokemon';
import type {
  ActiveCommissionState,
  ActiveExpeditionState,
  ActiveWorkSlot,
  ActiveWorkshopTask,
  ActivityLogEntry,
  AutoCatchPolicy,
  CommissionOffer,
  FarmPlotState,
  MasteryEntryState,
  PlayerSkillState,
  PsychicSchoolState,
} from './work';

export const CURRENT_SAVE_VERSION = 7;

export interface GameSaveState {
  version: number;
  lastSavedAtMs: number;
  /** 主队中的宝可梦 UID 列表（受建筑加成最高 6 只） */
  partyUids: string[];
  /** 所有已拥有宝可梦字典（主队 + 仓库） */
  pokemonById: Record<string, PokemonInstance>;
  /** 已解锁图鉴物种 ID 列表 */
  discoveredSpeciesIds: string[];
  /** 已收录的无进化特殊藏品/传说宝可梦物种 ID 列表（不占仓库，提供永久全局增益） */
  collectedSpecialIds: string[];
  /** 累计成功收服野生宝可梦次数 */
  totalCapturedCount: number;
  /** 背包物品数量映射 itemId -> count */
  inventory: Record<string, number>;
  /** 放生多余宝可梦获取的生态研究点数 */
  ecologyPoints: number;
  /** 使用生态研究点数扩充仓库的次数 */
  ecologyWarehouseExpansions: number;
  /** 玩家农场主9项技能等级 */
  playerSkills: Record<WorkCategory, PlayerSkillState>;
  /** 单条目独立专精经验映射（节点ID / 作物ID / 配方ID -> 专精状态） */
  masteryById: Record<string, MasteryEntryState>;
  /** 被动农田梯田地块列表 */
  farmPlots: FarmPlotState[];
  /** 农田唯一园艺主管宝可梦 UID（null 表示无主管，成熟后需手动收获） */
  farmSupervisorUid: string | null;
  /** 超能力各流派全局增益词条洗练与强化状态 */
  psychicSchools: Record<string, PsychicSchoolState>;
  /** 委托板当前刷新的野生求助单列表 */
  commissionBoard: CommissionOffer[];
  /** 正在执行中的长途委托派遣列表 */
  activeCommissions: ActiveCommissionState[];
  /** 已建成的农场设施状态 */
  buildings: Record<string, BuildingState>;
  /** 当前并行运转的野外工作槽位 */
  activeWorkSlots: Record<string, ActiveWorkSlot>;
  /** 当前并行运转的探险小队（主键 'main'） */
  activeExpeditions: Record<string, ActiveExpeditionState>;
  /** 玩家当前正在执行的工坊/建造队列 */
  activeWorkshop: ActiveWorkshopTask | null;
  /** 工坊驻场协助宝可梦槽位（cooking / crafting / construction 各最多 1 只主队宝可梦） */
  workshopAssistants: Partial<Record<WorkshopCategory, string>>;
  /** 全局探险自动投球策略配置 */
  autoCatchPolicy: AutoCatchPolicy;
  /** 近期重要事件日志（仅保留最近 30 条） */
  activityLogs: ActivityLogEntry[];
}

/** 离线收益结算摘要报告 */
export interface OfflineProgressReport {
  elapsedMs: number;
  itemsGained: Record<string, number>;
  itemsConsumed: Record<string, number>;
  pokemonCaptured: { speciesId: string; level: number; uid: string }[];
  pokemonLevelUps: { uid: string; speciesId: string; fromLevel: number; toLevel: number }[];
  playerSkillLevelUps: { category: WorkCategory; fromLevel: number; toLevel: number }[];
}
