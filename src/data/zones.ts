import type { ExplorationZoneDefinition } from '@/types';

export const EXPLORATION_ZONES_REGISTRY: Readonly<Record<string, ExplorationZoneDefinition>> = {
  emerald_outskirts: {
    id: 'emerald_outskirts',
    name: '翠绿林缘',
    icon: '🌿',
    description:
      '农场外围温和的浅林与溪滩。栖息着绿毛虫、大牙狸、乌波（草系双倍克制，收服后即可开启采矿与垂钓！）及少量腕力。',
    requiredPlayerLevel: 1,
    cycleDurationMs: 4200,
    satietyCostPerCycle: 4,
    pokemonExpReward: 24,
    playerExpReward: 20,
    bonusDrops: [
      { itemId: 'wild_honey', minQty: 1, maxQty: 1, chance: 0.35 },
      { itemId: 'red_apricorn', minQty: 1, maxQty: 2, chance: 0.5 },
    ],
    encounters: [
      { speciesId: 'caterpie', minLevel: 2, maxLevel: 4, weight: 23, baseCatchRate: 0.72 },
      { speciesId: 'bidoof', minLevel: 2, maxLevel: 5, weight: 20, baseCatchRate: 0.68 },
      { speciesId: 'pidgey', minLevel: 2, maxLevel: 5, weight: 16, baseCatchRate: 0.7 },
      { speciesId: 'zigzagoon', minLevel: 2, maxLevel: 5, weight: 14, baseCatchRate: 0.68 },
      { speciesId: 'wooper', minLevel: 3, maxLevel: 6, weight: 20, baseCatchRate: 0.65 },
      { speciesId: 'machop', minLevel: 4, maxLevel: 7, weight: 9, baseCatchRate: 0.55 },
      { speciesId: 'ditto', minLevel: 5, maxLevel: 8, weight: 2, baseCatchRate: 0.22 },
      { speciesId: 'snorlax', minLevel: 8, maxLevel: 10, weight: 2, baseCatchRate: 0.18 },
    ],
  },

  rocky_foothills: {
    id: 'rocky_foothills',
    name: '碎岩山麓',
    icon: '⛰️',
    description:
      '乱石嶙峋的向阳山坡。可邂逅采矿专家小拳石、建造大师搬运小匠、火系烹饪帮手卡蒂狗与电系工坊助手咩利羊。',
    requiredPlayerLevel: 4,
    cycleDurationMs: 5200,
    satietyCostPerCycle: 5,
    pokemonExpReward: 42,
    playerExpReward: 34,
    bonusDrops: [
      { itemId: 'copper_ore', minQty: 1, maxQty: 2, chance: 0.4 },
      { itemId: 'wild_honey', minQty: 1, maxQty: 1, chance: 0.3 },
      { itemId: 'vital_essence', minQty: 1, maxQty: 1, chance: 0.15 },
    ],
    encounters: [
      { speciesId: 'geodude', minLevel: 7, maxLevel: 11, weight: 23, baseCatchRate: 0.58 },
      { speciesId: 'mareep', minLevel: 8, maxLevel: 12, weight: 20, baseCatchRate: 0.55 },
      { speciesId: 'growlithe', minLevel: 8, maxLevel: 12, weight: 18, baseCatchRate: 0.48 },
      { speciesId: 'timburr', minLevel: 9, maxLevel: 13, weight: 17, baseCatchRate: 0.5 },
      { speciesId: 'riolu', minLevel: 9, maxLevel: 13, weight: 9, baseCatchRate: 0.44 },
      { speciesId: 'gastly', minLevel: 9, maxLevel: 13, weight: 8, baseCatchRate: 0.5 },
      { speciesId: 'tauros', minLevel: 12, maxLevel: 15, weight: 3, baseCatchRate: 0.2 },
      { speciesId: 'zapdos', minLevel: 22, maxLevel: 26, weight: 2, baseCatchRate: 0.08 },
    ],
  },

  clearwater_bay: {
    id: 'clearwater_bay',
    name: '碧波河湾',
    icon: '🌊',
    description:
      '水汽氤氲的生态河湾与花甸。栖息着杰尼龟、鲤鱼王、超能料理新星拉鲁拉丝，甚至偶有野生妙蛙种子出没。',
    requiredPlayerLevel: 8,
    cycleDurationMs: 6000,
    satietyCostPerCycle: 6,
    pokemonExpReward: 65,
    playerExpReward: 52,
    bonusDrops: [
      { itemId: 'river_shrimp', minQty: 1, maxQty: 2, chance: 0.45 },
      { itemId: 'vital_essence', minQty: 1, maxQty: 1, chance: 0.3 },
    ],
    encounters: [
      { speciesId: 'magikarp', minLevel: 8, maxLevel: 14, weight: 26, baseCatchRate: 0.7 },
      { speciesId: 'squirtle', minLevel: 11, maxLevel: 15, weight: 20, baseCatchRate: 0.42 },
      { speciesId: 'ralts', minLevel: 12, maxLevel: 16, weight: 20, baseCatchRate: 0.42 },
      { speciesId: 'swablu', minLevel: 12, maxLevel: 16, weight: 14, baseCatchRate: 0.5 },
      { speciesId: 'bulbasaur', minLevel: 12, maxLevel: 15, weight: 14, baseCatchRate: 0.42 },
      { speciesId: 'lapras', minLevel: 15, maxLevel: 19, weight: 4, baseCatchRate: 0.2 },
      { speciesId: 'celebi', minLevel: 22, maxLevel: 26, weight: 2, baseCatchRate: 0.08 },
    ],
  },

  ember_canyon: {
    id: 'ember_canyon',
    name: '熔岩峡谷',
    icon: '🌋',
    description:
      '地热涌动的赤红峡谷。小火龙、钢岩护卫可可多拉以及实力强悍的隆隆石、豪力在此盘踞，建议组建水/草/地面克制小队前往。',
    requiredPlayerLevel: 14,
    cycleDurationMs: 7000,
    satietyCostPerCycle: 7,
    pokemonExpReward: 98,
    playerExpReward: 78,
    bonusDrops: [
      { itemId: 'iron_ore', minQty: 1, maxQty: 2, chance: 0.5 },
      { itemId: 'vital_essence', minQty: 1, maxQty: 2, chance: 0.4 },
    ],
    encounters: [
      { speciesId: 'charmander', minLevel: 15, maxLevel: 19, weight: 22, baseCatchRate: 0.4 },
      { speciesId: 'aron', minLevel: 16, maxLevel: 21, weight: 22, baseCatchRate: 0.42 },
      { speciesId: 'murkrow', minLevel: 16, maxLevel: 20, weight: 16, baseCatchRate: 0.46 },
      { speciesId: 'graveler', minLevel: 20, maxLevel: 24, weight: 17, baseCatchRate: 0.34 },
      { speciesId: 'machoke', minLevel: 20, maxLevel: 24, weight: 17, baseCatchRate: 0.34 },
      { speciesId: 'absol', minLevel: 22, maxLevel: 26, weight: 4, baseCatchRate: 0.18 },
      { speciesId: 'moltres', minLevel: 28, maxLevel: 32, weight: 2, baseCatchRate: 0.08 },
    ],
  },

  misty_sanctuary: {
    id: 'misty_sanctuary',
    name: '云雾秘境',
    icon: '☁️',
    description:
      '无人区最深处的原始生态圣地。云海与灵湖之间生活着罕见的迷你龙、暴鲤龙、奇鲁莉安与可多拉。',
    requiredPlayerLevel: 20,
    cycleDurationMs: 8200,
    satietyCostPerCycle: 8,
    pokemonExpReward: 145,
    playerExpReward: 115,
    bonusDrops: [
      { itemId: 'vital_essence', minQty: 1, maxQty: 2, chance: 0.6 },
      { itemId: 'star_crystal', minQty: 1, maxQty: 1, chance: 0.35 },
    ],
    encounters: [
      { speciesId: 'kirlia', minLevel: 23, maxLevel: 28, weight: 24, baseCatchRate: 0.32 },
      { speciesId: 'lairon', minLevel: 25, maxLevel: 30, weight: 24, baseCatchRate: 0.3 },
      { speciesId: 'gyarados', minLevel: 27, maxLevel: 33, weight: 22, baseCatchRate: 0.25 },
      { speciesId: 'dratini', minLevel: 24, maxLevel: 30, weight: 24, baseCatchRate: 0.26 },
      { speciesId: 'articuno', minLevel: 32, maxLevel: 36, weight: 3, baseCatchRate: 0.08 },
      { speciesId: 'mew', minLevel: 35, maxLevel: 40, weight: 3, baseCatchRate: 0.06 },
    ],
  },
};
