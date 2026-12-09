import type {
  BuildingState,
  FarmPlotState,
  GatheringTaskDefinition,
  PokemonInstance,
} from '@/types';
import { getGlobalBuildingSpeedBonusPct } from './capacity';
import type { GlobalBonusSummary } from './globalBonuses';
import { getMasteryBonuses } from './mastery';
import { canPokemonPerformWork, collectPokemonTraitModifiers } from './workEfficiency';

export interface PassiveFarmStats {
  effectiveDurationMs: number;
  doubleDropChance: number;
  yieldMultiplier: number;
  speedBonusPct: number;
  effectiveSatietyCost: number;
  expMultiplier: number;
  playerExpMultiplier: number;
  masteryExpBonusPct: number;
  supervisorActive: boolean;
}

/**
 * 确保农田地块列表长度与当前开垦的梯田上限一致
 */
export function normalizeFarmPlots(
  plots: readonly FarmPlotState[],
  maxPlots: number,
): FarmPlotState[] {
  const result: FarmPlotState[] = [];
  for (let i = 0; i < maxPlots; i++) {
    const existing = plots.find((p) => p.plotIndex === i);
    result.push(
      existing
        ? { ...existing, plotIndex: i }
        : {
            plotIndex: i,
            cropTaskId: null,
            progressMs: 0,
            readyToHarvest: false,
          },
    );
  }
  return result;
}

/**
 * 计算单块被动农田梯田的生长周期、产量倍率与园艺主管（唯一槽位）全局增幅
 */
export function calculatePassiveFarmPlotStats(
  cropTask: GatheringTaskDefinition,
  supervisor: PokemonInstance | null,
  nowMs: number,
  farmingSkillLevel = 1,
  masteryLevel = 1,
  buildings: Readonly<Record<string, BuildingState>> = {},
  globalBonuses?: GlobalBonusSummary,
): PassiveFarmStats {
  const mastery = getMasteryBonuses(masteryLevel);
  let speedBonusPct =
    (farmingSkillLevel - 1) * 1.5 +
    getGlobalBuildingSpeedBonusPct(buildings) +
    mastery.speedBonusPct +
    (globalBonuses?.speedBonusPct ?? 0);

  let doubleDropChance =
    mastery.doubleDropChance + (globalBonuses?.doubleDropChance ?? 0);
  let yieldMultiplier = 1.0;
  let satietyReducePct = globalBonuses?.satietyCostReducePct ?? 0;
  let expGainPct = 0;
  let masteryExpBonusPct = globalBonuses?.masteryExpBonusPct ?? 0;
  let supervisorActive = false;

  if (
    supervisor &&
    supervisor.currentSatiety > 0 &&
    canPokemonPerformWork(supervisor, 'farming')
  ) {
    supervisorActive = true;
    const mods = collectPokemonTraitModifiers(supervisor, 'farming', nowMs);
    // 园艺主管全局增幅：基础 +20% 生长速度、每级 +1.2% 速度、+1% 产量（上限+50%）、+10% 丰收双倍率及特性叠加
    speedBonusPct += 20 + (supervisor.level - 1) * 1.2 + mods.speedPct;
    doubleDropChance = Math.min(0.95, doubleDropChance + 0.1 + mods.doubleDropChance);
    yieldMultiplier = Number((1 + Math.min(0.5, supervisor.level * 0.01)).toFixed(2));
    satietyReducePct = Math.min(80, satietyReducePct + mods.satietyReducePct);
    expGainPct = mods.expGainPct;
    masteryExpBonusPct += mods.masteryExpBonusPct;
  }

  const effectiveDurationMs = Math.max(
    60_000,
    Math.round(cropTask.baseDurationMs / (1 + speedBonusPct / 100)),
  );

  const effectiveSatietyCost = Math.max(
    1,
    Number((cropTask.satietyCostPerAction * (1 - satietyReducePct / 100)).toFixed(2)),
  );

  const masteryExpMult = 1 + mastery.workExpBonusPct / 100;

  return {
    effectiveDurationMs,
    doubleDropChance: Number(Math.min(0.95, doubleDropChance).toFixed(4)),
    yieldMultiplier,
    speedBonusPct: Number(speedBonusPct.toFixed(1)),
    effectiveSatietyCost,
    expMultiplier: Number(((1 + expGainPct / 100) * masteryExpMult).toFixed(3)),
    playerExpMultiplier: Number(masteryExpMult.toFixed(3)),
    masteryExpBonusPct,
    supervisorActive,
  };
}
