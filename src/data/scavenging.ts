import type { ScavengingSiteDefinition } from '@/types';

export const SCAVENGING_SITES_REGISTRY: Readonly<Record<string, ScavengingSiteDefinition>> = {
  abandoned_camp: {
    id: 'abandoned_camp',
    name: '废弃探险营地',
    icon: '⛺',
    description:
      '早期考察队留下的荒废营地。可搜寻到散落的精灵球、树果浓汤与木材，偶有概率拾得【拾荒者护符】。',
    requiredPlayerLevel: 1,
    baseDurationMs: 3600,
    baseSuccessRate: 0.65,
    stunDurationMs: 2500,
    satietyCostPerAction: 2,
    pokemonExpReward: 20,
    playerExpReward: 18,
    drops: [
      { itemId: 'poke_ball', minQty: 1, maxQty: 2, chance: 0.45 },
      { itemId: 'berry_stew', minQty: 1, maxQty: 1, chance: 0.4 },
      { itemId: 'soft_wood', minQty: 2, maxQty: 4, chance: 0.6 },
    ],
    uniqueLoot: [
      { itemId: 'scavenger_amulet', minQty: 1, maxQty: 1, chance: 0.025 },
    ],
  },

  forest_ruins: {
    id: 'forest_ruins',
    name: '林间古老遗迹',
    icon: '🏛️',
    description:
      '藤蔓缠绕的古代石砌遗迹。成功搜寻可获得超级球、野林甜蜜与蜜香果茶，极低概率发掘【幸运护符】。',
    requiredPlayerLevel: 6,
    baseDurationMs: 4600,
    baseSuccessRate: 0.58,
    stunDurationMs: 3000,
    satietyCostPerAction: 3,
    pokemonExpReward: 36,
    playerExpReward: 32,
    drops: [
      { itemId: 'great_ball', minQty: 1, maxQty: 1, chance: 0.35 },
      { itemId: 'wild_honey', minQty: 1, maxQty: 2, chance: 0.5 },
      { itemId: 'honey_mint_tea', minQty: 1, maxQty: 1, chance: 0.3 },
    ],
    uniqueLoot: [
      { itemId: 'amulet_coin_rare', minQty: 1, maxQty: 1, chance: 0.02 },
    ],
  },

  canyon_outpost: {
    id: 'canyon_outpost',
    name: '峡谷荒废哨站',
    icon: '🏚️',
    description:
      '矿脉深处废弃的物资中转站。藏有精铁矿石、高级球与特训甜汤，极低概率找到史诗级【气势头带】。',
    requiredPlayerLevel: 12,
    baseDurationMs: 5800,
    baseSuccessRate: 0.52,
    stunDurationMs: 3500,
    satietyCostPerAction: 4,
    pokemonExpReward: 60,
    playerExpReward: 54,
    drops: [
      { itemId: 'iron_ore', minQty: 1, maxQty: 3, chance: 0.55 },
      { itemId: 'ultra_ball', minQty: 1, maxQty: 1, chance: 0.3 },
      { itemId: 'vitality_candy_soup', minQty: 1, maxQty: 1, chance: 0.2 },
    ],
    uniqueLoot: [
      { itemId: 'focus_band_epic', minQty: 1, maxQty: 1, chance: 0.015 },
    ],
  },

  ancient_shrine: {
    id: 'ancient_shrine',
    name: '秘境灵能遗祠',
    icon: '⛩️',
    description:
      '无人区深处的神秘古代神祠。搜寻风险与回报并存，可获得星辉结晶、生态精华与各色神物。',
    requiredPlayerLevel: 18,
    baseDurationMs: 7000,
    baseSuccessRate: 0.45,
    stunDurationMs: 4000,
    satietyCostPerAction: 5,
    pokemonExpReward: 92,
    playerExpReward: 84,
    drops: [
      { itemId: 'star_crystal', minQty: 1, maxQty: 2, chance: 0.5 },
      { itemId: 'vital_essence', minQty: 1, maxQty: 2, chance: 0.6 },
      { itemId: 'safari_master_ball', minQty: 1, maxQty: 1, chance: 0.12 },
    ],
    uniqueLoot: [
      { itemId: 'focus_band_epic', minQty: 1, maxQty: 1, chance: 0.025 },
      { itemId: 'leftovers_legendary', minQty: 1, maxQty: 1, chance: 0.01 },
    ],
  },
};
