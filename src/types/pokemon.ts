/** 通用稀有度/品级（用于先天特性、携带道具、精灵球、高级料理） */
export type QualityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

/** 宝可梦18种标准属性 */
export type PokemonType =
  | 'normal'
  | 'fire'
  | 'water'
  | 'grass'
  | 'electric'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy';

/** 野外生产类工作（需委派宝可梦执行） */
export type FieldWorkCategory =
  | 'farming'      // 种植
  | 'foraging'     // 采集
  | 'woodcutting'  // 伐木
  | 'mining'       // 采矿
  | 'fishing';     // 钓鱼

/** 工坊与基建类工作（玩家直接排队列执行，可驻派对应属性宝可梦协助加速） */
export type WorkshopCategory =
  | 'cooking'      // 烹饪
  | 'crafting'     // 加工
  | 'construction';// 建造

/** 全部9项工作与农场主技能大类 */
export type WorkCategory = FieldWorkCategory | 'exploration' | WorkshopCategory;

/** 特性效果修正类型 */
export type TraitModifierType =
  | 'work_speed_pct'      // 指定或全局工作速度加成 (%)
  | 'double_drop_chance'  // 额外产出概率 (0~1)
  | 'satiety_cost_reduce' // 饱食度消耗降低 (%)
  | 'exp_gain_pct';       // 工作与探险经验获取加成 (%)

/** 特性词条效果定义 */
export interface TraitEffect {
  modifier: TraitModifierType;
  targetWork?: WorkCategory; // 若缺省则对所有工作生效
  valueByTier: Readonly<Record<QualityTier, number>>;
}

/** 先天特性模板（物种个体天生随机词条，每次进化额外觉醒1个） */
export interface InnateTraitDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly effect: TraitEffect;
}

/** 宝可梦个体已拥有的先天特性实例 */
export interface InnateTraitInstance {
  traitId: string;
  tier: QualityTier;
}

/** 进化条件定义 */
export interface EvolutionRule {
  readonly targetSpeciesId: string;
  readonly requiredLevel: number;
}

/** 宝可梦种族静态图鉴定义 */
export interface PokemonSpecies {
  readonly id: string;
  readonly dexNumber: number;
  readonly name: string;
  readonly emoji: string;
  readonly habitatHint: string;
  readonly types: readonly [PokemonType] | readonly [PokemonType, PokemonType];
  /** 该物种天生擅长或允许参与的工作列表（含工坊协助与探险） */
  readonly workCapabilities: readonly WorkCategory[];
  readonly baseMaxSatiety: number;
  readonly innateTraitPool: readonly string[];
  readonly evolutions: readonly EvolutionRule[];
}

/** 料理赋予的限时增益 Buff */
export interface ActiveTraitBuff {
  sourceItemId: string;
  /** 对先天特性数值的放大倍率，例如 1.25 表示先天特性效果 ×1.25 */
  innateTraitMultiplier: number;
  expiresAtMs: number;
}

/** 玩家收服/拥有的宝可梦个体运行时实例 */
export interface PokemonInstance {
  uid: string;
  speciesId: string;
  nickname?: string;
  level: number;
  exp: number;
  currentSatiety: number;
  maxSatiety: number;
  /** 先天特性列表：初始1个，每次进化额外获得1个 */
  innateTraits: InnateTraitInstance[];
  /** 携带道具ID（提供后天特性，最多1件） */
  heldItemId: string | null;
  /** 自动进食预设料理ID与触发阈值（0~1，默认 0.3 表示低于30%自动进食） */
  autoEatFoodId: string | null;
  autoEatThreshold: number;
  /** 当前生效的限时料理 Buff */
  activeBuffs: ActiveTraitBuff[];
  /** 当前委派的任务槽位标识（null 表示空闲；例如 'work:uid' | 'farm:0' | 'expedition:main' | 'assist:cooking'） */
  assignedSlotId: string | null;
}
