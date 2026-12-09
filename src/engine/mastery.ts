import type { MasteryEntryState } from '@/types';

export const MAX_MASTERY_LEVEL = 99;

/**
 * 计算单条目专精从当前等级升到下一级所需的专精经验
 */
export function getRequiredMasteryExpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(35 * Math.pow(safeLevel, 1.35));
}

/**
 * 根据条目基础耗时、全局“高效精通”加成与当前条目专精等级，计算单次完成该条目获得的专精经验
 * （参考 Melvor Idle：当前条目专精等级越高，后续获得该条目的专精经验也越快）
 */
export function calculateMasteryExpGain(
  baseDurationMs: number,
  masteryExpBonusPct = 0,
  currentMasteryLevel = 1,
): number {
  const seconds = Math.max(1, baseDurationMs / 1000);
  const levelBonusPct = getMasteryBonuses(currentMasteryLevel).masteryExpGainBonusPct;
  const raw =
    Math.pow(seconds, 0.78) *
    2.5 *
    (1 + levelBonusPct / 100) *
    (1 + masteryExpBonusPct / 100);
  return Math.max(3, Math.round(raw));
}

/**
 * 获取单条目专精等级提供的专属增益（仅对该具体条目生效）：
 * - 速度提升：每级 +0.5%（Lv.99 时 +49%）
 * - 双倍产出概率：每级 +0.25%（Lv.99 时 +24.5%）
 * - 工作经验加成（宝可梦EXP与玩家技能EXP）：每级 +1.0%（Lv.99 时 +98%）
 * - 专精经验加成：每级 +2.5%（Lv.99 时 +245%）
 */
export function getMasteryBonuses(masteryLevel: number): {
  speedBonusPct: number;
  doubleDropChance: number;
  workExpBonusPct: number;
  masteryExpGainBonusPct: number;
} {
  const clamped = Math.min(MAX_MASTERY_LEVEL, Math.max(1, Math.floor(masteryLevel)));
  return {
    speedBonusPct: Number(((clamped - 1) * 0.5).toFixed(1)),
    doubleDropChance: Number(((clamped - 1) * 0.0025).toFixed(4)),
    workExpBonusPct: Number(((clamped - 1) * 1.0).toFixed(1)),
    masteryExpGainBonusPct: Number(((clamped - 1) * 2.5).toFixed(1)),
  };
}

/**
 * 读取指定条目的专精状态（未记录时返回 Lv.1 / 0 EXP）
 */
export function getMasteryEntry(
  masteryById: Readonly<Record<string, MasteryEntryState>>,
  entryId: string,
): MasteryEntryState {
  return masteryById[entryId] ?? { level: 1, exp: 0 };
}

/**
 * 纯函数累加单条目专精经验并结算升级
 */
export function applyMasteryExpGain(
  masteryById: Readonly<Record<string, MasteryEntryState>>,
  entryId: string,
  gainedExp: number,
): {
  masteryById: Record<string, MasteryEntryState>;
  nextEntry: MasteryEntryState;
  levelsGained: number;
} {
  const current = getMasteryEntry(masteryById, entryId);
  if (gainedExp <= 0 || current.level >= MAX_MASTERY_LEVEL) {
    return {
      masteryById: { ...masteryById },
      nextEntry: current,
      levelsGained: 0,
    };
  }

  let level = current.level;
  let exp = current.exp + Math.round(gainedExp);
  let levelsGained = 0;

  while (level < MAX_MASTERY_LEVEL) {
    const req = getRequiredMasteryExpForNextLevel(level);
    if (exp < req) break;
    exp -= req;
    level += 1;
    levelsGained += 1;
  }

  if (level >= MAX_MASTERY_LEVEL) {
    exp = 0;
  }

  const nextEntry: MasteryEntryState = { level, exp };
  return {
    masteryById: {
      ...masteryById,
      [entryId]: nextEntry,
    },
    nextEntry,
    levelsGained,
  };
}
