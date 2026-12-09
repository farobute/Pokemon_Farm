import type { CommissionTemplateDefinition } from '@/types';

export const COMMISSIONS_REGISTRY: Readonly<
  Record<string, CommissionTemplateDefinition>
> = {
  comm_berry_supply: {
    id: 'comm_berry_supply',
    title: '林缘树果补给站',
    requesterName: '长耳兔群落',
    icon: '🍲',
    description: '林缘的小型野生群落急需一批树果浓汤与基础精灵球以度过寒潮。',
    tier: 'common',
    requiredPlayerLevel: 1,
    baseDurationMs: 25 * 60 * 1000,
    satietyCost: 12,
    requiredItems: [
      { itemId: 'berry_stew', quantity: 3 },
      { itemId: 'poke_ball', quantity: 2 },
    ],
    rewardEcologyPoints: 18,
    rewardPlayerExp: 180,
    rewardPokemonExp: 220,
    rewardItems: [
      { itemId: 'wild_honey', minQty: 2, maxQty: 4, chance: 1.0 },
      { itemId: 'vital_essence', minQty: 1, maxQty: 2, chance: 0.65 },
    ],
  },

  comm_timber_bridge: {
    id: 'comm_timber_bridge',
    title: '溪流木桥修缮',
    requesterName: '河狸生态组',
    icon: '🪵',
    description: '暴雨冲垮了浅溪木桥，需要调运一批柔韧原木与粗砺石材加固河岸。',
    tier: 'common',
    requiredPlayerLevel: 1,
    baseDurationMs: 28 * 60 * 1000,
    satietyCost: 14,
    requiredItems: [
      { itemId: 'soft_wood', quantity: 10 },
      { itemId: 'rough_stone', quantity: 8 },
    ],
    rewardEcologyPoints: 20,
    rewardPlayerExp: 210,
    rewardPokemonExp: 250,
    rewardItems: [
      { itemId: 'great_ball', minQty: 2, maxQty: 3, chance: 0.85 },
      { itemId: 'wheat_berry_bread', minQty: 2, maxQty: 3, chance: 0.9 },
    ],
  },

  comm_fish_feast: {
    id: 'comm_fish_feast',
    title: '河湾水产慰问',
    requesterName: '沼王护卫队',
    icon: '🍞',
    description: '碧波河湾巡护的野生宝可梦需要麦香果酱面包与香烤溪鱼补充体力。',
    tier: 'common',
    requiredPlayerLevel: 4,
    baseDurationMs: 30 * 60 * 1000,
    satietyCost: 15,
    requiredItems: [
      { itemId: 'wheat_berry_bread', quantity: 3 },
      { itemId: 'grilled_carp', quantity: 3 },
    ],
    rewardEcologyPoints: 24,
    rewardPlayerExp: 260,
    rewardPokemonExp: 310,
    rewardItems: [
      { itemId: 'vital_essence', minQty: 2, maxQty: 3, chance: 0.85 },
      { itemId: 'honey_mint_tea', minQty: 1, maxQty: 2, chance: 0.7 },
    ],
  },

  comm_copper_beacons: {
    id: 'comm_copper_beacons',
    title: '山麓信号塔维护',
    requesterName: '自爆磁怪观测站',
    icon: '🔷',
    description: '碎岩山麓的生态监测仪需要赤铜矿石与超级球零件进行例行检修。',
    tier: 'rare',
    requiredPlayerLevel: 6,
    baseDurationMs: 30 * 60 * 1000,
    satietyCost: 16,
    requiredItems: [
      { itemId: 'copper_ore', quantity: 8 },
      { itemId: 'great_ball', quantity: 3 },
    ],
    rewardEcologyPoints: 34,
    rewardPlayerExp: 360,
    rewardPokemonExp: 440,
    rewardItems: [
      { itemId: 'vitality_candy_soup', minQty: 1, maxQty: 2, chance: 0.85 },
      { itemId: 'legendary_beacon', minQty: 1, maxQty: 1, chance: 0.35 },
    ],
  },

  comm_tea_ceremony: {
    id: 'comm_tea_ceremony',
    title: '秘境果茶茶会',
    requesterName: '沙奈朵长老会',
    icon: '🍵',
    description: '森林深处的超能系聚落邀请飞行信使送去蜜香果茶与文柚果以换取灵能馈赠。',
    tier: 'rare',
    requiredPlayerLevel: 10,
    baseDurationMs: 32 * 60 * 1000,
    satietyCost: 18,
    requiredItems: [
      { itemId: 'honey_mint_tea', quantity: 3 },
      { itemId: 'sitrus_berry', quantity: 8 },
    ],
    rewardEcologyPoints: 40,
    rewardPlayerExp: 440,
    rewardPokemonExp: 540,
    rewardItems: [
      { itemId: 'ultra_ball', minQty: 2, maxQty: 3, chance: 0.9 },
      { itemId: 'legendary_beacon', minQty: 1, maxQty: 1, chance: 0.45 },
    ],
  },

  comm_canyon_rescue: {
    id: 'comm_canyon_rescue',
    title: '峡谷紧急救援',
    requesterName: '波士可多拉巡逻队',
    icon: '🚨',
    description: '熔岩峡谷发生落石，急需精铁矿石、高级球与碧波鲜虾咖喱支援前线！',
    tier: 'urgent',
    requiredPlayerLevel: 14,
    baseDurationMs: 35 * 60 * 1000,
    satietyCost: 22,
    requiredItems: [
      { itemId: 'iron_ore', quantity: 8 },
      { itemId: 'ultra_ball', quantity: 2 },
      { itemId: 'shrimp_curry', quantity: 2 },
    ],
    rewardEcologyPoints: 58,
    rewardPlayerExp: 650,
    rewardPokemonExp: 800,
    rewardItems: [
      { itemId: 'safari_master_ball', minQty: 1, maxQty: 1, chance: 0.6 },
      { itemId: 'legendary_beacon', minQty: 1, maxQty: 1, chance: 0.85 },
      { itemId: 'rare_candy_tart', minQty: 1, maxQty: 1, chance: 0.5 },
    ],
  },

  comm_sanctuary_offering: {
    id: 'comm_sanctuary_offering',
    title: '云雾圣地供奉',
    requesterName: '秘境守护灵',
    icon: '✨',
    description: '向云雾秘境深处献上金鳞秘境盛宴与星辉结晶，必将引来传说宝可梦的回应！',
    tier: 'urgent',
    requiredPlayerLevel: 18,
    baseDurationMs: 35 * 60 * 1000,
    satietyCost: 24,
    requiredItems: [
      { itemId: 'salmon_feast', quantity: 1 },
      { itemId: 'star_crystal', quantity: 3 },
    ],
    rewardEcologyPoints: 75,
    rewardPlayerExp: 900,
    rewardPokemonExp: 1100,
    rewardItems: [
      { itemId: 'legendary_beacon', minQty: 1, maxQty: 1, chance: 1.0 },
      { itemId: 'lucky_egg_epic', minQty: 1, maxQty: 1, chance: 0.35 },
    ],
  },
};
