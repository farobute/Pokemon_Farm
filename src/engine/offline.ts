import type { GameSaveState, OfflineProgressReport, WorkCategory } from '@/types';
import { advanceGameTick, MAX_OFFLINE_DURATION_MS } from './tick';

/** 离线模拟最小时间达到 5 秒以上才触发结算报告 */
export const MIN_OFFLINE_REPORT_THRESHOLD_MS = 5_000;

/** 离线分片步长（1000ms 步进，兼顾精确自动进食/升级边界与毫秒级运行性能） */
const OFFLINE_SLICE_MS = 1_000;

/**
 * 复用核心纯函数 `advanceGameTick` 分片模拟离线挂机进度并生成收益统计报告
 */
export function simulateOfflineProgress(
  initialState: GameSaveState,
  rawElapsedMs: number,
  nowMs: number,
  rng: () => number = Math.random,
): { nextState: GameSaveState; report: OfflineProgressReport | null } {
  const clampedElapsedMs = Math.min(
    MAX_OFFLINE_DURATION_MS,
    Math.max(0, Math.floor(rawElapsedMs)),
  );

  const hasAnyActiveTask =
    Object.keys(initialState.activeWorkSlots).length > 0 ||
    Object.keys(initialState.activeExpeditions).length > 0 ||
    initialState.activeCommissions.length > 0 ||
    initialState.activeWorkshop !== null ||
    initialState.farmPlots.some((p) => p.cropTaskId !== null);

  if (clampedElapsedMs < MIN_OFFLINE_REPORT_THRESHOLD_MS || !hasAnyActiveTask) {
    return {
      nextState: { ...initialState, lastSavedAtMs: nowMs },
      report: null,
    };
  }

  let current = initialState;
  let remaining = clampedElapsedMs;
  let simulatedClock = nowMs - clampedElapsedMs;

  while (remaining > 0) {
    const step = Math.min(OFFLINE_SLICE_MS, remaining);
    simulatedClock += step;
    remaining -= step;
    current = advanceGameTick(current, step, simulatedClock, {
      rng,
      emitLogs: false,
    });
  }

  // 统计物品净增与净消耗
  const itemsGained: Record<string, number> = {};
  const itemsConsumed: Record<string, number> = {};
  const allItemIds = new Set([
    ...Object.keys(initialState.inventory),
    ...Object.keys(current.inventory),
  ]);

  for (const id of allItemIds) {
    const before = initialState.inventory[id] ?? 0;
    const after = current.inventory[id] ?? 0;
    if (after > before) {
      itemsGained[id] = after - before;
    } else if (before > after) {
      itemsConsumed[id] = before - after;
    }
  }

  // 统计新收服宝可梦与原有宝可梦升级
  const pokemonCaptured: OfflineProgressReport['pokemonCaptured'] = [];
  const pokemonLevelUps: OfflineProgressReport['pokemonLevelUps'] = [];

  for (const [uid, poke] of Object.entries(current.pokemonById)) {
    const prev = initialState.pokemonById[uid];
    if (!prev) {
      pokemonCaptured.push({
        uid,
        speciesId: poke.speciesId,
        level: poke.level,
      });
    } else if (poke.level > prev.level) {
      pokemonLevelUps.push({
        uid,
        speciesId: poke.speciesId,
        fromLevel: prev.level,
        toLevel: poke.level,
      });
    }
  }

  // 统计农场主技能升级
  const playerSkillLevelUps: OfflineProgressReport['playerSkillLevelUps'] = [];
  for (const cat of Object.keys(current.playerSkills) as WorkCategory[]) {
    const prevLv = initialState.playerSkills[cat].level;
    const nextLv = current.playerSkills[cat].level;
    if (nextLv > prevLv) {
      playerSkillLevelUps.push({
        category: cat,
        fromLevel: prevLv,
        toLevel: nextLv,
      });
    }
  }

  return {
    nextState: { ...current, lastSavedAtMs: nowMs },
    report: {
      elapsedMs: clampedElapsedMs,
      itemsGained,
      itemsConsumed,
      pokemonCaptured,
      pokemonLevelUps,
      playerSkillLevelUps,
    },
  };
}
