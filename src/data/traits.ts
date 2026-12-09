import type { InnateTraitDefinition } from '@/types';

export const INNATE_TRAITS_REGISTRY: Readonly<Record<string, InnateTraitDefinition>> = {
  forest_gatherer: {
    id: 'forest_gatherer',
    name: '林间采集者',
    description: '林地采集时工作速度提升',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'foraging',
      valueByTier: { common: 10, uncommon: 18, rare: 28, epic: 42, legendary: 60 },
    },
  },
  keen_forager: {
    id: 'keen_forager',
    name: '敏锐嗅觉',
    description: '林地采集时有概率额外获得一份产物',
    effect: {
      modifier: 'double_drop_chance',
      targetWork: 'foraging',
      valueByTier: { common: 0.08, uncommon: 0.14, rare: 0.22, epic: 0.32, legendary: 0.45 },
    },
  },
  verdant_blessing: {
    id: 'verdant_blessing',
    name: '新绿赐福',
    description: '农田种植时有概率额外收获一份作物',
    effect: {
      modifier: 'double_drop_chance',
      targetWork: 'farming',
      valueByTier: { common: 0.08, uncommon: 0.15, rare: 0.24, epic: 0.35, legendary: 0.5 },
    },
  },
  photosynthesis: {
    id: 'photosynthesis',
    name: '光合滋养',
    description: '农田种植速度提升',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'farming',
      valueByTier: { common: 12, uncommon: 20, rare: 30, epic: 45, legendary: 65 },
    },
  },
  timber_cleaver: {
    id: 'timber_cleaver',
    name: '巨木劈斩',
    description: '森林伐木时工作速度提升',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'woodcutting',
      valueByTier: { common: 12, uncommon: 20, rare: 32, epic: 46, legendary: 65 },
    },
  },
  lumber_bounty: {
    id: 'lumber_bounty',
    name: '林木丰产',
    description: '森林伐木时有概率额外获得一份原木',
    effect: {
      modifier: 'double_drop_chance',
      targetWork: 'woodcutting',
      valueByTier: { common: 0.08, uncommon: 0.14, rare: 0.22, epic: 0.32, legendary: 0.45 },
    },
  },
  rock_breaker: {
    id: 'rock_breaker',
    name: '碎岩重击',
    description: '矿脉采掘时工作速度提升',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'mining',
      valueByTier: { common: 12, uncommon: 20, rare: 32, epic: 46, legendary: 65 },
    },
  },
  ore_intuition: {
    id: 'ore_intuition',
    name: '矿脉直觉',
    description: '矿脉采掘时有概率额外获得一份矿石',
    effect: {
      modifier: 'double_drop_chance',
      targetWork: 'mining',
      valueByTier: { common: 0.08, uncommon: 0.15, rare: 0.24, epic: 0.35, legendary: 0.48 },
    },
  },
  tidal_angler: {
    id: 'tidal_angler',
    name: '激流垂钓',
    description: '水域垂钓速度提升',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'fishing',
      valueByTier: { common: 12, uncommon: 20, rare: 32, epic: 46, legendary: 65 },
    },
  },
  abundant_shoal: {
    id: 'abundant_shoal',
    name: '鱼群亲和',
    description: '水域垂钓时有概率额外捕获一份水产',
    effect: {
      modifier: 'double_drop_chance',
      targetWork: 'fishing',
      valueByTier: { common: 0.08, uncommon: 0.15, rare: 0.24, epic: 0.35, legendary: 0.48 },
    },
  },
  artisan_flame: {
    id: 'artisan_flame',
    name: '匠心炉火',
    description: '驻场协助烹饪时提升制作速度',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'cooking',
      valueByTier: { common: 12, uncommon: 22, rare: 34, epic: 48, legendary: 68 },
    },
  },
  precision_spark: {
    id: 'precision_spark',
    name: '精密火花',
    description: '驻场协助道具加工时提升制作速度',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'crafting',
      valueByTier: { common: 12, uncommon: 22, rare: 34, epic: 48, legendary: 68 },
    },
  },
  master_builder: {
    id: 'master_builder',
    name: '土木巧匠',
    description: '驻场协助农场建造时提升施工速度',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'construction',
      valueByTier: { common: 15, uncommon: 25, rare: 38, epic: 52, legendary: 75 },
    },
  },
  slow_metabolism: {
    id: 'slow_metabolism',
    name: '节能代谢',
    description: '所有工作与探险的饱食度消耗降低',
    effect: {
      modifier: 'satiety_cost_reduce',
      valueByTier: { common: 8, uncommon: 14, rare: 22, epic: 30, legendary: 40 },
    },
  },
  quick_learner: {
    id: 'quick_learner',
    name: '勤勉好学',
    description: '从所有工作与探险中获得的经验提升',
    effect: {
      modifier: 'exp_gain_pct',
      valueByTier: { common: 10, uncommon: 18, rare: 28, epic: 40, legendary: 60 },
    },
  },
  untamed_vigor: {
    id: 'untamed_vigor',
    name: '荒野活力',
    description: '所有工作与探险行动速度全面提升',
    effect: {
      modifier: 'work_speed_pct',
      valueByTier: { common: 7, uncommon: 13, rare: 20, epic: 30, legendary: 45 },
    },
  },
  // ================= 新增三大特性类别 =================
  efficient_mastery: {
    id: 'efficient_mastery',
    name: '高效精通',
    description: '执行或协助任何工作时，获得的单条目专精经验提升',
    effect: {
      modifier: 'mastery_exp_pct',
      valueByTier: { common: 15, uncommon: 25, rare: 38, epic: 55, legendary: 80 },
    },
  },
  verdant_harmony: {
    id: 'verdant_harmony',
    name: '生机共鸣',
    description: '兼顾种植速度提升与农田双倍丰收概率',
    effect: {
      modifier: 'work_speed_and_double_drop',
      targetWork: 'farming',
      valueByTier: { common: 8, uncommon: 14, rare: 22, epic: 32, legendary: 45 },
      secondaryValueByTier: { common: 0.05, uncommon: 0.09, rare: 0.14, epic: 0.21, legendary: 0.3 },
    },
  },
  master_craftsmanship: {
    id: 'master_craftsmanship',
    name: '巧夺天工',
    description: '驻场协助道具加工时，同时提升制作速度与双倍产出概率',
    effect: {
      modifier: 'work_speed_and_double_drop',
      targetWork: 'crafting',
      valueByTier: { common: 8, uncommon: 14, rare: 22, epic: 32, legendary: 45 },
      secondaryValueByTier: { common: 0.05, uncommon: 0.09, rare: 0.14, epic: 0.21, legendary: 0.3 },
    },
  },
  fishing_star: {
    id: 'fishing_star',
    name: '钓鱼明星',
    description: '垂钓完成时有概率免球直接捕获野生水系宝可梦（满仓自动折算生态点）',
    effect: {
      modifier: 'work_encounter_capture',
      targetWork: 'fishing',
      valueByTier: { common: 0.02, uncommon: 0.035, rare: 0.055, epic: 0.08, legendary: 0.12 },
      encounterSpeciesIds: ['magikarp', 'wooper', 'squirtle'],
    },
  },
  forest_encounter: {
    id: 'forest_encounter',
    name: '林间奇遇',
    description: '林地采集完成时有概率免球结识并收服林栖宝可梦（满仓自动折算生态点）',
    effect: {
      modifier: 'work_encounter_capture',
      targetWork: 'foraging',
      valueByTier: { common: 0.02, uncommon: 0.035, rare: 0.05, epic: 0.075, legendary: 0.11 },
      encounterSpeciesIds: ['caterpie', 'bidoof', 'bulbasaur'],
    },
  },
  ore_encounter: {
    id: 'ore_encounter',
    name: '岩洞奇遇',
    description: '矿脉采掘完成时有概率免球发现并收服矿脉宝可梦（满仓自动折算生态点）',
    effect: {
      modifier: 'work_encounter_capture',
      targetWork: 'mining',
      valueByTier: { common: 0.02, uncommon: 0.035, rare: 0.05, epic: 0.075, legendary: 0.11 },
      encounterSpeciesIds: ['geodude', 'aron'],
    },
  },
};
