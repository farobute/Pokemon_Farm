import type { BuildingDefinition } from '@/types';

/** 基础主队容量为 3，通过营地扩建最高达 6 只 */
export const BASE_PARTY_CAPACITY = 3;
/** 基础农田地块数为 1，通过农田开垦最高达 5 块 */
export const BASE_FARM_PLOTS = 1;
/** 基础宝可梦仓库容量为 25，通过生态牧场扩建最高达 100 */
export const BASE_WAREHOUSE_CAPACITY = 25;

export const BUILDINGS_REGISTRY: Readonly<Record<string, BuildingDefinition>> = {
  camp_tents: {
    id: 'camp_tents',
    name: '生态伙伴营帐',
    icon: '⛺',
    description: '改善农场休息环境，每升 1 级增加 1 个主队宝可梦席位（基础 3 席，满级达 6 宠满编并行！）。',
    maxLevel: 3,
    requiredConstructionLevel: 1,
    baseBuildDurationMs: 5000,
    playerExpPerLevel: 45,
    effectType: 'party_slot_capacity',
    effectValuePerLevel: 1,
    costsByLevel: [
      [
        { itemId: 'soft_wood', quantity: 8 },
        { itemId: 'oran_berry', quantity: 5 },
      ],
      [
        { itemId: 'sturdy_oak', quantity: 12 },
        { itemId: 'rough_stone', quantity: 10 },
        { itemId: 'copper_ore', quantity: 6 },
      ],
      [
        { itemId: 'iron_pine', quantity: 15 },
        { itemId: 'iron_ore', quantity: 10 },
        { itemId: 'sweet_wheat', quantity: 15 },
      ],
    ],
  },

  terraced_fields: {
    id: 'terraced_fields',
    name: '生态梯田开垦',
    icon: '🌱',
    description: '开垦肥沃农田并铺设灌溉水渠，每升 1 级额外解锁 1 块可并行委派宝可梦的农田地块（最高 5 块）。',
    maxLevel: 4,
    requiredConstructionLevel: 1,
    baseBuildDurationMs: 4500,
    playerExpPerLevel: 40,
    effectType: 'farm_plot_capacity',
    effectValuePerLevel: 1,
    costsByLevel: [
      [
        { itemId: 'soft_wood', quantity: 6 },
        { itemId: 'rough_stone', quantity: 6 },
      ],
      [
        { itemId: 'sturdy_oak', quantity: 10 },
        { itemId: 'rough_stone', quantity: 12 },
      ],
      [
        { itemId: 'iron_pine', quantity: 12 },
        { itemId: 'copper_ore', quantity: 10 },
      ],
      [
        { itemId: 'ancient_heartwood', quantity: 6 },
        { itemId: 'star_crystal', quantity: 4 },
      ],
    ],
  },

  crafting_workshop: {
    id: 'crafting_workshop',
    name: '精密锻造工坊',
    icon: '⚒️',
    description: '解锁超级球、高级球、大师球及高品级携带护具加工配方，同时每级使道具加工基础速度提升 10%。',
    maxLevel: 3,
    requiredConstructionLevel: 2,
    baseBuildDurationMs: 6000,
    playerExpPerLevel: 55,
    effectType: 'unlock_crafting_tier',
    effectValuePerLevel: 10,
    costsByLevel: [
      [
        { itemId: 'soft_wood', quantity: 10 },
        { itemId: 'rough_stone', quantity: 10 },
        { itemId: 'copper_ore', quantity: 4 },
      ],
      [
        { itemId: 'sturdy_oak', quantity: 16 },
        { itemId: 'iron_ore', quantity: 8 },
      ],
      [
        { itemId: 'iron_pine', quantity: 16 },
        { itemId: 'star_crystal', quantity: 5 },
      ],
    ],
  },

  gourmet_kitchen: {
    id: 'gourmet_kitchen',
    name: '树果料理厨房',
    icon: '🍳',
    description: '解锁特性增益果茶、咖喱盛宴与经验特训料理配方，同时每级使料理烹饪基础速度提升 10%。',
    maxLevel: 3,
    requiredConstructionLevel: 2,
    baseBuildDurationMs: 6000,
    playerExpPerLevel: 55,
    effectType: 'unlock_cooking_tier',
    effectValuePerLevel: 10,
    costsByLevel: [
      [
        { itemId: 'soft_wood', quantity: 10 },
        { itemId: 'rough_stone', quantity: 8 },
        { itemId: 'sweet_wheat', quantity: 6 },
      ],
      [
        { itemId: 'sturdy_oak', quantity: 14 },
        { itemId: 'copper_ore', quantity: 10 },
        { itemId: 'sitrus_berry', quantity: 8 },
      ],
      [
        { itemId: 'iron_pine', quantity: 14 },
        { itemId: 'iron_ore', quantity: 10 },
        { itemId: 'ancient_heartwood', quantity: 4 },
      ],
    ],
  },

  ecological_pasture: {
    id: 'ecological_pasture',
    name: '自然生态牧场',
    icon: '🏡',
    description: '扩建宽敞舒适的栖息保护区，每升 1 级增加 25 个宝可梦仓库容纳上限。',
    maxLevel: 3,
    requiredConstructionLevel: 3,
    baseBuildDurationMs: 5500,
    playerExpPerLevel: 50,
    effectType: 'warehouse_capacity',
    effectValuePerLevel: 25,
    costsByLevel: [
      [
        { itemId: 'soft_wood', quantity: 15 },
        { itemId: 'rough_stone', quantity: 10 },
      ],
      [
        { itemId: 'sturdy_oak', quantity: 20 },
        { itemId: 'copper_ore', quantity: 10 },
      ],
      [
        { itemId: 'iron_pine', quantity: 20 },
        { itemId: 'iron_ore', quantity: 12 },
      ],
    ],
  },

  harmony_windmill: {
    id: 'harmony_windmill',
    name: '丰饶生态风车',
    icon: '🏛️',
    description: '无人区农场的标志性枢纽设施，每升 1 级使全场所有野外生产、探险与工坊速度永久提升 8%！',
    maxLevel: 5,
    requiredConstructionLevel: 5,
    baseBuildDurationMs: 8000,
    playerExpPerLevel: 85,
    effectType: 'global_work_speed_pct',
    effectValuePerLevel: 8,
    costsByLevel: [
      [
        { itemId: 'sturdy_oak', quantity: 12 },
        { itemId: 'copper_ore', quantity: 8 },
      ],
      [
        { itemId: 'sturdy_oak', quantity: 18 },
        { itemId: 'iron_ore', quantity: 8 },
      ],
      [
        { itemId: 'iron_pine', quantity: 18 },
        { itemId: 'iron_ore', quantity: 14 },
      ],
      [
        { itemId: 'iron_pine', quantity: 24 },
        { itemId: 'star_crystal', quantity: 5 },
      ],
      [
        { itemId: 'ancient_heartwood', quantity: 10 },
        { itemId: 'star_crystal', quantity: 10 },
      ],
    ],
  },

  commission_station: {
    id: 'commission_station',
    name: '生态委托通讯站',
    icon: '🕊️',
    description:
      '架设远程信鸽与生态电台，每升 1 级增加委托板同时刷新数量（基础 3 个→最高 5 个）、提升委托派遣速度 10%，并在 Lv.2 解锁同时派遣 2 项委托！',
    maxLevel: 3,
    requiredConstructionLevel: 2,
    baseBuildDurationMs: 5500,
    playerExpPerLevel: 50,
    effectType: 'commission_capacity',
    effectValuePerLevel: 10,
    costsByLevel: [
      [
        { itemId: 'soft_wood', quantity: 12 },
        { itemId: 'copper_ore', quantity: 6 },
      ],
      [
        { itemId: 'sturdy_oak', quantity: 16 },
        { itemId: 'iron_ore', quantity: 8 },
      ],
      [
        { itemId: 'iron_pine', quantity: 18 },
        { itemId: 'star_crystal', quantity: 4 },
      ],
    ],
  },
};
