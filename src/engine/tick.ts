import type { GameSaveState } from '@/types';

/** 默认在线帧步进间隔（毫秒） */
export const DEFAULT_TICK_INTERVAL_MS = 100;

/** 最大离线结算时长上限（默认 24 小时） */
export const MAX_OFFLINE_DURATION_MS = 24 * 60 * 60 * 1000;

/**
 * 纯函数游戏状态步进入口骨架（后续在此统一驱动工作进度条、饱食度扣减、自动进食与探险循环）。
 * 在线实时 Tick 与离线补偿结算共用同一套纯函数逻辑，确保数值完全一致。
 */
export function advanceGameTick(
  state: GameSaveState,
  deltaMs: number,
  nowMs: number,
): GameSaveState {
  if (deltaMs <= 0) return state;

  return {
    ...state,
    lastSavedAtMs: nowMs,
  };
}
