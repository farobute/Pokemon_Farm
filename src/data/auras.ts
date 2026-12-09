import type { SpecialCollectionDefinition, TeamAuraDefinition } from '@/types';

/** 一阶进化最终形态独有全队光环注册表 */
export const TEAM_AURAS_REGISTRY: Readonly<Record<string, TeamAuraDefinition>> = {
  rain_dance: {
    id: 'rain_dance',
    name: '雨天',
    description: '全队水域垂钓与被动农田种植速度 +18%，垂钓双倍产出 +8%',
    targetWorks: ['fishing', 'farming'],
    speedBonusPct: 18,
    doubleDropChance: 0.08,
  },
  damp_loam: {
    id: 'damp_loam',
    name: '湿润沃土',
    description: '全队矿脉采掘与被动农田种植速度 +12%，双倍产出概率 +12%',
    targetWorks: ['mining', 'farming'],
    speedBonusPct: 12,
    doubleDropChance: 0.12,
  },
  sunny_patrol: {
    id: 'sunny_patrol',
    name: '暖阳巡护',
    description: '全队料理烹饪与无人区探险速度 +16%',
    targetWorks: ['cooking', 'exploration'],
    speedBonusPct: 16,
    doubleDropChance: 0,
  },
  dam_foreman: {
    id: 'dam_foreman',
    name: '筑坝工头',
    description: '全队森林伐木与农场建造速度 +18%，伐木双倍产出 +8%',
    targetWorks: ['woodcutting', 'construction'],
    speedBonusPct: 18,
    doubleDropChance: 0.08,
  },
  aura_resonance: {
    id: 'aura_resonance',
    name: '波导共鸣',
    description: '全队超能力共鸣与无人区探险速度 +16%',
    targetWorks: ['psychic', 'exploration'],
    speedBonusPct: 16,
    doubleDropChance: 0,
  },
  scavenger_instinct: {
    id: 'scavenger_instinct',
    name: '拾荒本能',
    description: '全队拾荒寻宝与林地采集速度 +16%，拾荒双倍掉落 +8%',
    targetWorks: ['scavenging', 'foraging'],
    speedBonusPct: 16,
    doubleDropChance: 0.08,
  },
  night_patrol: {
    id: 'night_patrol',
    name: '暗夜巡视',
    description: '全队拾荒寻宝与道具加工速度 +15%',
    targetWorks: ['scavenging', 'crafting'],
    speedBonusPct: 15,
    doubleDropChance: 0,
  },
  tailwind_cruise: {
    id: 'tailwind_cruise',
    name: '顺风巡航',
    description: '全队生态委托派遣与无人区探险速度 +18%',
    targetWorks: ['commission', 'exploration'],
    speedBonusPct: 18,
    doubleDropChance: 0,
  },
};

/** 无进化稀有生态与传说/幻之藏品宝可梦注册表（不占仓库，激活永久全局被动增益） */
export const SPECIAL_COLLECTIONS_REGISTRY: Readonly<
  Record<string, SpecialCollectionDefinition>
> = {
  tauros: {
    speciesId: 'tauros',
    rarityCategory: 'rare_ecology',
    bonusDescription: '永久提升全局林地采集、森林伐木与矿脉采掘速度 +12%',
    repeatEncounterEcologyPoints: 18,
    effect: {
      targetWorks: ['foraging', 'woodcutting', 'mining'],
      speedBonusPct: 12,
    },
  },
  lapras: {
    speciesId: 'lapras',
    rarityCategory: 'rare_ecology',
    bonusDescription: '永久提升全局水域垂钓双倍产出概率 +15%',
    repeatEncounterEcologyPoints: 20,
    effect: {
      targetWorks: ['fishing'],
      doubleDropChance: 0.15,
    },
  },
  ditto: {
    speciesId: 'ditto',
    rarityCategory: 'rare_ecology',
    bonusDescription: '永久提升全局所有工作与配方获得的单条目专精经验 +15%',
    repeatEncounterEcologyPoints: 20,
    effect: {
      masteryExpBonusPct: 15,
    },
  },
  snorlax: {
    speciesId: 'snorlax',
    rarityCategory: 'rare_ecology',
    bonusDescription: '永久降低全队宝可梦所有工作的饱食度消耗 12%',
    repeatEncounterEcologyPoints: 22,
    effect: {
      satietyCostReducePct: 12,
    },
  },
  absol: {
    speciesId: 'absol',
    rarityCategory: 'rare_ecology',
    bonusDescription: '永久提升无人区探险速度 +12% 与全野外双倍掉落率 +6%',
    repeatEncounterEcologyPoints: 22,
    effect: {
      targetWorks: ['exploration', 'foraging', 'mining', 'woodcutting', 'fishing'],
      speedBonusPct: 12,
      doubleDropChance: 0.06,
    },
  },
  articuno: {
    speciesId: 'articuno',
    rarityCategory: 'legendary_mythical',
    bonusDescription: '传说庇护：永久提升全队水域垂钓与料理烹饪速度 +18%，双倍产出 +8%',
    repeatEncounterEcologyPoints: 35,
    effect: {
      targetWorks: ['fishing', 'cooking'],
      speedBonusPct: 18,
      doubleDropChance: 0.08,
    },
  },
  zapdos: {
    speciesId: 'zapdos',
    rarityCategory: 'legendary_mythical',
    bonusDescription: '传说庇护：永久提升道具加工与矿脉采掘速度 +18%，双倍产出 +8%',
    repeatEncounterEcologyPoints: 35,
    effect: {
      targetWorks: ['crafting', 'mining'],
      speedBonusPct: 18,
      doubleDropChance: 0.08,
    },
  },
  moltres: {
    speciesId: 'moltres',
    rarityCategory: 'legendary_mythical',
    bonusDescription: '传说庇护：永久提升全队所有工作与探险速度 +12%',
    repeatEncounterEcologyPoints: 35,
    effect: {
      speedBonusPct: 12,
    },
  },
  celebi: {
    speciesId: 'celebi',
    rarityCategory: 'legendary_mythical',
    bonusDescription: '时之森神祝：永久缩短所有被动农田作物生长周期 18%，并提升农田双倍丰收率 +12%',
    repeatEncounterEcologyPoints: 40,
    effect: {
      targetWorks: ['farming'],
      speedBonusPct: 18,
      doubleDropChance: 0.12,
    },
  },
  mew: {
    speciesId: 'mew',
    rarityCategory: 'legendary_mythical',
    bonusDescription: '幻之先祖祝福：永久提升全局精灵球捕获率 +20%，并提升全局专精经验 +15%',
    repeatEncounterEcologyPoints: 45,
    effect: {
      catchRateBonusPct: 20,
      masteryExpBonusPct: 15,
    },
  },
};
