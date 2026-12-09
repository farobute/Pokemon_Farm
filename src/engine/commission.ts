import { COMMISSIONS_REGISTRY } from '@/data/commissions';
import type {
  BuildingState,
  CommissionOffer,
  CommissionTemplateDefinition,
  PokemonInstance,
} from '@/types';
import { getBuildingLevel } from './capacity';
import type { GlobalBonusSummary } from './globalBonuses';
import { calculatePokemonWorkStats, type ComputedWorkStats } from './workEfficiency';

export function getCommissionBoardSize(
  buildings: Readonly<Record<string, BuildingState>>,
): number {
  const lv = getBuildingLevel(buildings, 'commission_station');
  return Math.min(5, 3 + lv);
}

export function getMaxActiveCommissions(
  buildings: Readonly<Record<string, BuildingState>>,
): number {
  return getBuildingLevel(buildings, 'commission_station') >= 2 ? 2 : 1;
}

export function getCommissionBuildingSpeedBonusPct(
  buildings: Readonly<Record<string, BuildingState>>,
): number {
  return getBuildingLevel(buildings, 'commission_station') * 10;
}

/**
 * 为委托板生成 3~5 个符合当前委托技能等级的野生宝可梦求助委托
 */
export function generateCommissionBoard(
  commissionSkillLevel: number,
  buildings: Readonly<Record<string, BuildingState>>,
  nowMs: number,
  rng: () => number = Math.random,
): CommissionOffer[] {
  const targetCount = getCommissionBoardSize(buildings);
  const allTemplates = Object.values(COMMISSIONS_REGISTRY);
  const unlocked = allTemplates.filter(
    (t) => t.requiredPlayerLevel <= commissionSkillLevel,
  );
  const pool = unlocked.length > 0 ? unlocked : allTemplates.slice(0, 2);

  const offers: CommissionOffer[] = [];
  for (let i = 0; i < targetCount; i++) {
    const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    const tpl = pool[idx]!;
    offers.push({
      offerId: `offer-${nowMs}-${i}-${Math.floor(rng() * 100000)}`,
      templateId: tpl.id,
      tier: tpl.tier,
      createdAtMs: nowMs,
    });
  }
  return offers;
}

/**
 * 计算飞行/龙系信使执行约 30 分钟长途委托的实际耗时与收益参数
 */
export function calculateCommissionStats(
  template: CommissionTemplateDefinition,
  courier: PokemonInstance,
  nowMs: number,
  commissionSkillLevel = 1,
  masteryLevel = 1,
  buildings: Readonly<Record<string, BuildingState>> = {},
  globalBonuses?: GlobalBonusSummary,
): ComputedWorkStats {
  const stationSpeed = getCommissionBuildingSpeedBonusPct(buildings);
  const combinedGlobal: GlobalBonusSummary = {
    speedBonusPct: (globalBonuses?.speedBonusPct ?? 0) + stationSpeed,
    doubleDropChance: globalBonuses?.doubleDropChance ?? 0,
    catchRateBonusPct: globalBonuses?.catchRateBonusPct ?? 0,
    masteryExpBonusPct: globalBonuses?.masteryExpBonusPct ?? 0,
    satietyCostReducePct: globalBonuses?.satietyCostReducePct ?? 0,
    explorationPowerBonusPct: globalBonuses?.explorationPowerBonusPct ?? 0,
  };

  return calculatePokemonWorkStats(
    courier,
    'commission',
    template.baseDurationMs,
    template.satietyCost,
    nowMs,
    commissionSkillLevel,
    buildings,
    masteryLevel,
    combinedGlobal,
  );
}
