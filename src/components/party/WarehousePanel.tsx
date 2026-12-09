import { useState } from 'react';
import { INNATE_TRAITS_REGISTRY, ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import {
  calculateReleaseEcologyPoints,
  compareQualityTier,
  ECOLOGY_WAREHOUSE_EXPANSION_STEP,
  getEcologyWarehouseExpansionCost,
  getHighestInnateTraitTier,
  getMaxPartyCapacity,
  getMaxWarehouseCapacity,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import type { QualityTier, WorkCategory } from '@/types';
import {
  TIER_BADGE_CLASSES,
  TIER_LABELS,
  TYPE_BADGE_CLASSES,
  TYPE_LABELS,
  WORK_CATEGORY_ICONS,
  WORK_CATEGORY_LABELS,
} from '@/utils/format';

export function WarehousePanel() {
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const buildings = useGameStore((s) => s.buildings);
  const ecologyPoints = useGameStore((s) => s.ecologyPoints);
  const ecologyWarehouseExpansions = useGameStore(
    (s) => s.ecologyWarehouseExpansions,
  );
  const moveToParty = useGameStore((s) => s.moveToParty);
  const moveToWarehouse = useGameStore((s) => s.moveToWarehouse);
  const releasePokemon = useGameStore((s) => s.releasePokemon);
  const releaseWarehouseByTier = useGameStore((s) => s.releaseWarehouseByTier);
  const expandWarehouseWithEcologyPoints = useGameStore(
    (s) => s.expandWarehouseWithEcologyPoints,
  );

  const [workFilter, setWorkFilter] = useState<WorkCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<'tier' | 'level' | 'dex'>('tier');

  const maxParty = getMaxPartyCapacity(buildings);
  const maxWarehouse = getMaxWarehouseCapacity(
    buildings,
    ecologyWarehouseExpansions,
  );
  const expansionCost = getEcologyWarehouseExpansionCost(
    ecologyWarehouseExpansions,
  );
  const canExpandWarehouse = ecologyPoints >= expansionCost;

  const allWarehouse = Object.values(pokemonById).filter(
    (p) => !partyUids.includes(p.uid),
  );

  const batchSummaryByTier = (['common', 'uncommon', 'rare'] as const).map(
    (tier) => {
      const list = allWarehouse.filter(
        (p) => getHighestInnateTraitTier(p) === tier,
      );
      const pts = list.reduce(
        (sum, p) => sum + calculateReleaseEcologyPoints(p),
        0,
      );
      return { tier, count: list.length, pts };
    },
  );

  const warehousePokemons = allWarehouse
    .filter((p) => {
      if (workFilter === 'all') return true;
      return SPECIES_REGISTRY[p.speciesId]?.workCapabilities.includes(workFilter);
    })
    .sort((a, b) => {
      if (sortBy === 'level') return b.level - a.level;
      if (sortBy === 'dex') {
        return (
          (SPECIES_REGISTRY[a.speciesId]?.dexNumber ?? 999) -
          (SPECIES_REGISTRY[b.speciesId]?.dexNumber ?? 999)
        );
      }
      const bestA = a.innateTraits.reduce<QualityTier>(
        (best, t) => (compareQualityTier(t.tier, best) > 0 ? t.tier : best),
        'common',
      );
      const bestB = b.innateTraits.reduce<QualityTier>(
        (best, t) => (compareQualityTier(t.tier, best) > 0 ? t.tier : best),
        'common',
      );
      const cmp = compareQualityTier(bestB, bestA);
      return cmp !== 0 ? cmp : b.level - a.level;
    });

  const filterCategories: readonly (WorkCategory | 'all')[] = [
    'all',
    'foraging',
    'farming',
    'woodcutting',
    'mining',
    'fishing',
    'scavenging',
    'psychic',
    'commission',
    'cooking',
    'crafting',
    'construction',
  ];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100">
            宝可梦生态仓库 ({warehousePokemons.length} / {maxWarehouse})
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            对比收服个体的先天特性词条与品级择优编入主队（当前主队 {partyUids.length}/{maxParty}）；多余个体可放归自然换取生态研究点数。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300">
            🌿 生态研究点数：{ecologyPoints} 点
          </div>
          <button
            type="button"
            disabled={!canExpandWarehouse}
            onClick={expandWarehouseWithEcologyPoints}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              canExpandWarehouse
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
            }`}
          >
            +{ECOLOGY_WAREHOUSE_EXPANSION_STEP} 仓库席位 ({expansionCost} 🌿)
          </button>
        </div>
      </div>

      {/* 当前主队速览条 */}
      <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
        <div className="mb-2 text-xs font-semibold text-slate-400">
          当前主队阵容 ({partyUids.length} / {maxParty})
        </div>
        <div className="flex flex-wrap gap-2">
          {partyUids.map((uid) => {
            const p = pokemonById[uid];
            if (!p) return null;
            const sp = SPECIES_REGISTRY[p.speciesId];
            return (
              <div
                key={uid}
                className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-1.5 text-xs"
              >
                <span>{sp?.emoji}</span>
                <span className="font-semibold text-slate-200">{sp?.name}</span>
                <span className="text-emerald-300">Lv.{p.level}</span>
                {partyUids.length > 1 && (
                  <button
                    type="button"
                    onClick={() => moveToWarehouse(uid)}
                    className="ml-1 rounded bg-slate-700 px-1.5 py-0.5 text-[11px] text-slate-300 hover:bg-slate-600"
                  >
                    移至仓库
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 筛选与排序栏 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {filterCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setWorkFilter(cat)}
              className={`rounded-lg px-2.5 py-1.5 text-xs transition ${
                workFilter === cat
                  ? 'bg-emerald-500/20 font-semibold text-emerald-300 border border-emerald-500/40'
                  : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat === 'all'
                ? '全部适性'
                : `${WORK_CATEGORY_ICONS[cat]} ${WORK_CATEGORY_LABELS[cat]}`}
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
        >
          <option value="tier">按最高特性品级排序</option>
          <option value="level">按等级从高到低</option>
          <option value="dex">按图鉴编号排序</option>
        </select>
      </div>

      {/* 按最高特性品级一键批量放生栏 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-900/60 px-4 py-2.5 text-xs">
        <span className="font-semibold text-slate-300">
          🧹 快捷清理仓库（仅放生最高词条为对应品级的仓库个体，携带道具自动归还）：
        </span>
        <div className="flex flex-wrap gap-2">
          {batchSummaryByTier.map(({ tier, count, pts }) => (
            <button
              key={tier}
              type="button"
              disabled={count === 0}
              onClick={() => releaseWarehouseByTier(tier)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                count > 0
                  ? `${TIER_BADGE_CLASSES[tier]} hover:brightness-125`
                  : 'cursor-not-allowed border-slate-800 bg-slate-950/50 text-slate-600'
              }`}
            >
              一键放生{TIER_LABELS[tier]} ({count}只 · +{pts}🌿)
            </button>
          ))}
        </div>
      </div>

      {warehousePokemons.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-10 text-center text-sm text-slate-500">
          仓库中暂无符合筛选条件的宝可梦。制造精灵球并派遣小队前往【无人区探险】收服新伙伴吧！
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {warehousePokemons.map((poke) => {
            const sp = SPECIES_REGISTRY[poke.speciesId];
            const releasePts = calculateReleaseEcologyPoints(poke);
            const canJoinParty = partyUids.length < maxParty;
            const held = poke.heldItemId ? ITEMS_REGISTRY[poke.heldItemId] : null;

            return (
              <div
                key={poke.uid}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/75 p-4"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{sp?.emoji}</span>
                      <div>
                        <div className="font-bold text-slate-100">
                          {sp?.name ?? poke.speciesId}{' '}
                          <span className="text-xs font-semibold text-emerald-300">
                            Lv.{poke.level}
                          </span>
                        </div>
                        <div className="mt-0.5 flex gap-1">
                          {sp?.types.map((t) => (
                            <span
                              key={t}
                              className={`rounded border px-1.5 py-0.2 text-[10px] ${TYPE_BADGE_CLASSES[t]}`}
                            >
                              {TYPE_LABELS[t]}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {sp?.workCapabilities.map((wc) => (
                      <span
                        key={wc}
                        className="rounded bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-400"
                      >
                        {WORK_CATEGORY_ICONS[wc]} {WORK_CATEGORY_LABELS[wc]}
                      </span>
                    ))}
                  </div>

                  <div className="mt-2.5 space-y-1 border-t border-slate-800/80 pt-2 text-xs">
                    {poke.innateTraits.map((t) => {
                      const tDef = INNATE_TRAITS_REGISTRY[t.traitId];
                      return (
                        <div
                          key={t.traitId}
                          className="flex items-center justify-between text-slate-300"
                        >
                          <span>
                            {tDef?.name} ·{' '}
                            <span className="text-[11px] text-slate-400">
                              {tDef?.description}
                            </span>
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${TIER_BADGE_CLASSES[t.tier]}`}
                          >
                            {TIER_LABELS[t.tier]}
                          </span>
                        </div>
                      );
                    })}
                    {held && (
                      <div className="text-[11px] text-emerald-300">
                        携带：{held.icon} {held.name}（放生时自动归还背包）
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex gap-2 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    disabled={!canJoinParty}
                    onClick={() => moveToParty(poke.uid)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                      canJoinParty
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'cursor-not-allowed bg-slate-800 text-slate-500'
                    }`}
                  >
                    {canJoinParty ? '编入主队' : '主队已满'}
                  </button>
                  <button
                    type="button"
                    onClick={() => releasePokemon(poke.uid)}
                    className="rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
                  >
                    放归 (+{releasePts}🌿)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
