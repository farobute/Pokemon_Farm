import type { BuildingState } from './building';
import type { PokemonInstance, WorkCategory } from './pokemon';
import type { ActiveExpeditionState, ActiveWorkSlot, PlayerSkillState } from './work';

export const CURRENT_SAVE_VERSION = 1;

export interface GameSaveState {
  version: number;
  lastSavedAtMs: number;
  /** 队伍中的宝可梦 UID 列表（最多 6 只） */
  partyUids: string[];
  /** 所有已收服宝可梦字典（包含主队与仓库内个体） */
  pokemonById: Record<string, PokemonInstance>;
  /** 已解锁图鉴物种 ID 集合 */
  discoveredSpeciesIds: string[];
  /** 背包物品数量映射 itemId -> count */
  inventory: Record<string, number>;
  /** 放生多余宝可梦获取的生态研究点数 */
  ecologyPoints: number;
  /** 玩家农场主各项技能等级 */
  playerSkills: Record<WorkCategory, PlayerSkillState>;
  /** 已建成的农场设施状态 */
  buildings: Record<string, BuildingState>;
  /** 当前并行运转的工作槽位 */
  activeWorkSlots: Record<string, ActiveWorkSlot>;
  /** 当前并行运转的探险小队 */
  activeExpeditions: Record<string, ActiveExpeditionState>;
}

/** 离线收益结算摘要报告 */
export interface OfflineProgressReport {
  elapsedMs: number;
  itemsGained: Record<string, number>;
  foodConsumed: Record<string, number>;
  pokemonCapturedCount: number;
  pokemonLevelUps: Record<string, number>;
}
