import type { InnateTraitDefinition, ItemDefinition, PokemonSpecies } from '@/types';

/** 初始示例先天特性表 */
export const STARTER_INNATE_TRAITS: Record<string, InnateTraitDefinition> = {
  forest_gatherer: {
    id: 'forest_gatherer',
    name: '林间采集者',
    description: '采集时行动速度提升',
    effect: {
      modifier: 'work_speed_pct',
      targetWork: 'foraging',
      valueByTier: {
        common: 10,
        uncommon: 18,
        rare: 28,
        epic: 40,
        legendary: 60,
      },
    },
  },
  verdant_blessing: {
    id: 'verdant_blessing',
    name: '新绿赐福',
    description: '种植作物时有概率额外收获一份产物',
    effect: {
      modifier: 'double_drop_chance',
      targetWork: 'farming',
      valueByTier: {
        common: 0.08,
        uncommon: 0.14,
        rare: 0.22,
        epic: 0.32,
        legendary: 0.45,
      },
    },
  },
};

/** 初始宝可梦进化链样例（妙蛙种子 -> 妙蛙草 -> 妙蛙花） */
export const STARTER_SPECIES_REGISTRY: Record<string, PokemonSpecies> = {
  bulbasaur: {
    id: 'bulbasaur',
    dexNumber: 1,
    name: '妙蛙种子',
    types: ['grass', 'poison'],
    workCapabilities: ['farming', 'foraging', 'woodcutting', 'exploration'],
    baseMaxSatiety: 100,
    innateTraitPool: ['forest_gatherer', 'verdant_blessing'],
    evolutions: [{ targetSpeciesId: 'ivysaur', requiredLevel: 16 }],
  },
  ivysaur: {
    id: 'ivysaur',
    dexNumber: 2,
    name: '妙蛙草',
    types: ['grass', 'poison'],
    workCapabilities: ['farming', 'foraging', 'woodcutting', 'exploration'],
    baseMaxSatiety: 135,
    innateTraitPool: ['forest_gatherer', 'verdant_blessing'],
    evolutions: [{ targetSpeciesId: 'venusaur', requiredLevel: 32 }],
  },
  venusaur: {
    id: 'venusaur',
    dexNumber: 3,
    name: '妙蛙花',
    types: ['grass', 'poison'],
    workCapabilities: ['farming', 'foraging', 'woodcutting', 'exploration'],
    baseMaxSatiety: 180,
    innateTraitPool: ['forest_gatherer', 'verdant_blessing'],
    evolutions: [],
  },
};

/** 基础道具与料理样例 */
export const STARTER_ITEMS_REGISTRY: Record<string, ItemDefinition> = {
  red_apricorn: {
    id: 'red_apricorn',
    name: '红球果',
    category: 'material',
    tier: 'common',
    description: '无人区林地采集获得的球果，可用于加工普通精灵球。',
  },
  oran_berry: {
    id: 'oran_berry',
    name: '橙橙果',
    category: 'material',
    tier: 'common',
    description: '清甜多汁的野生树果，是制作基础农场料理的常见食材。',
  },
  poke_ball: {
    id: 'poke_ball',
    name: '普通精灵球',
    category: 'pokeball',
    tier: 'common',
    description: '由红球果加工制成的基础精灵球，可在探险击败野生宝可梦后进行收服。',
    pokeball: {
      catchPowerMultiplier: 1.0,
    },
  },
  rocky_helmet_common: {
    id: 'rocky_helmet_common',
    name: '凸凸头盔',
    category: 'held_item',
    tier: 'common',
    description: '坚硬的矿石护具，宝可梦携带后采矿时有概率额外获得一份产物。',
    heldTrait: {
      name: '碎岩反馈',
      description: '采矿时有概率获得双倍矿石产出',
      effect: {
        modifier: 'double_drop_chance',
        targetWork: 'mining',
        valueByTier: {
          common: 0.1,
          uncommon: 0.18,
          rare: 0.28,
          epic: 0.4,
          legendary: 0.55,
        },
      },
    },
  },
  berry_stew: {
    id: 'berry_stew',
    name: '树果浓汤',
    category: 'dish',
    tier: 'common',
    description: '香气扑鼻的基础料理，能够快速回复宝可梦的工作饱食度。',
    dish: {
      satietyRestore: 45,
    },
  },
};
