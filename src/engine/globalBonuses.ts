import { SPECIAL_COLLECTIONS_REGISTRY, TEAM_AURAS_REGISTRY } from '@/data/auras';
import { PSYCHIC_SCHOOLS_REGISTRY } from '@/data/psychic';
import { SPECIES_REGISTRY } from '@/data/species';
import type {
  GameSaveState,
  PokemonInstance,
  PsychicSchoolState,
  TeamAuraDefinition,
  WorkCategory,
} from '@/types';

export interface ActiveTeamAuraEntry {
  aura: TeamAuraDefinition;
  sourceSpeciesName: string;
}

export interface GlobalBonusSummary {
  speedBonusPct: number;
  doubleDropChance: number;
  catchRateBonusPct: number;
  masteryExpBonusPct: number;
  satietyCostReducePct: number;
  explorationPowerBonusPct: number;
}

/**
 * 获取当前主队（6宠席位内）所有生效的唯一全队光环。
 * 规则：仅主队内的一阶进化光环种生效（仓库不生效）；同名光环去重（取最高数值），不同名光环叠加。
 */
export function getActivePartyTeamAuras(
  partyUids: readonly string[],
  pokemonById: Readonly<Record<string, PokemonInstance>>,
): ActiveTeamAuraEntry[] {
  const byAuraId = new Map<string, ActiveTeamAuraEntry>();

  for (const uid of partyUids) {
    const poke = pokemonById[uid];
    if (!poke) continue;
    const species = SPECIES_REGISTRY[poke.speciesId];
    const auraId = species?.teamAuraId;
    if (!species || !auraId) continue;

    const aura = TEAM_AURAS_REGISTRY[auraId];
    if (!aura) continue;

    const existing = byAuraId.get(auraId);
    if (!existing || aura.speedBonusPct > existing.aura.speedBonusPct) {
      byAuraId.set(auraId, { aura, sourceSpeciesName: species.name });
    }
  }

  return Array.from(byAuraId.values());
}

/**
 * 统一计算全局被动增益（主队一阶进化光环 + 图鉴特殊藏品馆永久被动）
 */
export function getGlobalBonusSummary(
  state: Pick<
    GameSaveState,
    'partyUids' | 'pokemonById' | 'collectedSpecialIds'
  > & { psychicSchools?: Readonly<Record<string, PsychicSchoolState>> },
  targetWork?: WorkCategory,
): GlobalBonusSummary {
  let speedBonusPct = 0;
  let doubleDropChance = 0;
  let catchRateBonusPct = 0;
  let masteryExpBonusPct = 0;
  let satietyCostReducePct = 0;
  let explorationPowerBonusPct = 0;

  // 1. 主队活跃全队光环
  const auras = getActivePartyTeamAuras(state.partyUids, state.pokemonById);
  for (const { aura } of auras) {
    if (!targetWork || aura.targetWorks.includes(targetWork)) {
      speedBonusPct += aura.speedBonusPct;
      doubleDropChance += aura.doubleDropChance;
    }
  }

  // 2. 图鉴特殊藏品馆永久全局增益
  for (const speciesId of state.collectedSpecialIds) {
    const col = SPECIAL_COLLECTIONS_REGISTRY[speciesId];
    if (!col) continue;
    const eff = col.effect;
    const workMatches =
      !eff.targetWorks || !targetWork || eff.targetWorks.includes(targetWork);

    if (workMatches) {
      speedBonusPct += eff.speedBonusPct ?? 0;
      doubleDropChance += eff.doubleDropChance ?? 0;
    }
    catchRateBonusPct += eff.catchRateBonusPct ?? 0;
    masteryExpBonusPct += eff.masteryExpBonusPct ?? 0;
    satietyCostReducePct += eff.satietyCostReducePct ?? 0;
  }

  // 3. 超能力共鸣流派全局词条增益
  if (state.psychicSchools) {
    for (const schoolState of Object.values(state.psychicSchools)) {
      const def = PSYCHIC_SCHOOLS_REGISTRY[schoolState.schoolId];
      if (!def) continue;
      for (const slotDef of def.modifierSlots) {
        const rank = schoolState.slotRanks[slotDef.slotIndex] ?? 0;
        if (rank <= 0) continue;
        const val = slotDef.valuePerRank * rank;
        switch (slotDef.type) {
          case 'global_speed_pct':
            speedBonusPct += val;
            break;
          case 'global_double_drop_pct':
            doubleDropChance += val / 100;
            break;
          case 'exploration_power_pct':
            explorationPowerBonusPct += val;
            break;
          case 'mastery_exp_pct':
            masteryExpBonusPct += val;
            break;
          case 'catch_rate_pct':
            catchRateBonusPct += val;
            break;
        }
      }
    }
  }

  return {
    speedBonusPct: Number(speedBonusPct.toFixed(1)),
    doubleDropChance: Number(doubleDropChance.toFixed(4)),
    catchRateBonusPct,
    masteryExpBonusPct,
    satietyCostReducePct: Math.min(50, satietyCostReducePct),
    explorationPowerBonusPct,
  };
}
