import { useState } from 'react';
import {
  INNATE_TRAITS_REGISTRY,
  ITEMS_REGISTRY,
  SPECIAL_COLLECTIONS_REGISTRY,
  SPECIES_REGISTRY,
} from '@/data';
import {
  ECOLOGY_WAREHOUSE_EXPANSION_STEP,
  getEcologyWarehouseExpansionCost,
  getMaxWarehouseCapacity,
  QUALITY_TIER_ORDER,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import type { InnateTraitDefinition } from '@/types';
import {
  TIER_BADGE_CLASSES,
  TIER_LABELS,
  TYPE_BADGE_CLASSES,
  TYPE_LABELS,
  WORK_CATEGORY_ICONS,
  WORK_CATEGORY_LABELS,
} from '@/utils/format';

type PokedexSubTab = 'species' | 'collections' | 'traits' | 'ecology';

function formatTraitTierValue(
  trait: InnateTraitDefinition,
  tier: (typeof QUALITY_TIER_ORDER)[number],
): string {
  const val = trait.effect.valueByTier[tier];
  if (trait.effect.modifier === 'double_drop_chance') {
    return `+${Math.round(val * 100)}%`;
  }
  if (trait.effect.modifier === 'satiety_cost_reduce') {
    return `-${val}%`;
  }
  if (trait.effect.modifier === 'work_speed_and_double_drop') {
    const secVal = trait.effect.secondaryValueByTier?.[tier] ?? 0;
    return `+${val}%速 / +${Math.round(secVal * 100)}%双倍`;
  }
  if (trait.effect.modifier === 'work_encounter_capture') {
    return `${(val * 100).toFixed(1)}%`;
  }
  return `+${val}%`;
}

export function PokedexPanel() {
  const discoveredSpeciesIds = useGameStore((s) => s.discoveredSpeciesIds);
  const collectedSpecialIds = useGameStore((s) => s.collectedSpecialIds);
  const totalCapturedCount = useGameStore((s) => s.totalCapturedCount);
  const ecologyPoints = useGameStore((s) => s.ecologyPoints);
  const ecologyWarehouseExpansions = useGameStore(
    (s) => s.ecologyWarehouseExpansions,
  );
  const buildings = useGameStore((s) => s.buildings);
  const inventory = useGameStore((s) => s.inventory);
  const redeemEcologyItem = useGameStore((s) => s.redeemEcologyItem);
  const expandWarehouseWithEcologyPoints = useGameStore(
    (s) => s.expandWarehouseWithEcologyPoints,
  );

  const [subTab, setSubTab] = useState<PokedexSubTab>('species');

  const allSpecies = Object.values(SPECIES_REGISTRY).sort(
    (a, b) => a.dexNumber - b.dexNumber,
  );
  const allTraits = Object.values(INNATE_TRAITS_REGISTRY);
  const allCollections = Object.values(SPECIAL_COLLECTIONS_REGISTRY);
  const exchangeItems = Object.values(ITEMS_REGISTRY).filter(
    (item) => typeof item.ecologyExchangeCost === 'number',
  );

  const maxWarehouse = getMaxWarehouseCapacity(
    buildings,
    ecologyWarehouseExpansions,
  );
  const warehouseExpansionCost = getEcologyWarehouseExpansionCost(
    ecologyWarehouseExpansions,
  );
  const canExpandWarehouse = ecologyPoints >= warehouseExpansionCost;

  return (
    <div className="space-y-5">
      {/* 顶部子标签切换栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('species')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === 'species'
                ? 'border border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                : 'border border-slate-800 bg-slate-950/60 text-slate-300 hover:text-slate-100'
            }`}
          >
            📖 物种图鉴 ({discoveredSpeciesIds.length}/{allSpecies.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('collections')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === 'collections'
                ? 'border border-amber-500/40 bg-amber-500/20 text-amber-300'
                : 'border border-slate-800 bg-slate-950/60 text-slate-300 hover:text-slate-100'
            }`}
          >
            🏆 特殊藏品馆 ({collectedSpecialIds.length}/{allCollections.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('traits')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === 'traits'
                ? 'border border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                : 'border border-slate-800 bg-slate-950/60 text-slate-300 hover:text-slate-100'
            }`}
          >
            ✨ 特性图鉴 ({allTraits.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ecology')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              subTab === 'ecology'
                ? 'border border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                : 'border border-slate-800 bg-slate-950/60 text-slate-300 hover:text-slate-100'
            }`}
          >
            🌿 生态研究中心 & 兑换
          </button>
        </div>

        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
          可用生态点数：{ecologyPoints} 🌿
        </div>
      </div>

      {/* 子标签 1：物种图鉴 */}
      {subTab === 'species' && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-100">
                📖 无人区生态图鉴 ({discoveredSpeciesIds.length} / {allSpecies.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                累计收服野生宝可梦 {totalCapturedCount} 次。未解锁物种会显示栖息地与进化线索。
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {allSpecies.map((sp) => {
              const unlocked = discoveredSpeciesIds.includes(sp.id);
              const evo = sp.evolutions[0];
              const evoTarget = evo ? SPECIES_REGISTRY[evo.targetSpeciesId] : null;

              return (
                <div
                  key={sp.id}
                  className={`rounded-xl border p-3.5 transition ${
                    unlocked
                      ? 'border-slate-800 bg-slate-950/70'
                      : 'border-slate-800/60 bg-slate-950/30 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{unlocked ? sp.emoji : '❔'}</span>
                      <div>
                        <div className="font-mono text-[11px] text-slate-500">
                          #{String(sp.dexNumber).padStart(3, '0')}
                        </div>
                        <div className="text-sm font-bold text-slate-100">
                          {unlocked ? sp.name : '未发现物种'}
                        </div>
                      </div>
                    </div>
                    {unlocked && (
                      <div className="flex gap-1">
                        {sp.types.map((t) => (
                          <span
                            key={t}
                            className={`rounded border px-1.5 py-0.5 text-[10px] ${TYPE_BADGE_CLASSES[t]}`}
                          >
                            {TYPE_LABELS[t]}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 text-[11px] text-slate-400">
                    📍 生态线索：{sp.habitatHint}
                  </div>

                  {unlocked && (
                    <>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {sp.workCapabilities.map((wc) => (
                          <span
                            key={wc}
                            className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300"
                          >
                            {WORK_CATEGORY_ICONS[wc]} {WORK_CATEGORY_LABELS[wc]}
                          </span>
                        ))}
                      </div>
                      {evo && evoTarget && (
                        <div className="mt-2 text-[11px] text-amber-300/90">
                          ✨ Lv.{evo.requiredLevel} 进化为 {evoTarget.name}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 子标签 1.5：生态特殊藏品馆（无进化稀有生态 & 传说/幻之宝可梦） */}
      {subTab === 'collections' && (
        <section className="rounded-xl border border-amber-500/25 bg-slate-900/80 p-5">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-amber-200">
              🏆 生态特殊藏品馆 ({collectedSpecialIds.length} / {allCollections.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              无进化稀有生态种与传说/幻之宝可梦收服后不占用任何仓库容量，立即永久激活全局被动增益！已收录后再次击败不再消耗精灵球，而是直接获赠生态精华与生态研究点数。
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {allCollections.map((col) => {
              const sp = SPECIES_REGISTRY[col.speciesId];
              const collected = collectedSpecialIds.includes(col.speciesId);
              const isLegendary = col.rarityCategory === 'legendary_mythical';

              return (
                <div
                  key={col.speciesId}
                  className={`rounded-xl border p-4 transition ${
                    collected
                      ? isLegendary
                        ? 'border-amber-400/50 bg-amber-500/10'
                        : 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-950/50 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{collected ? sp?.emoji : '❔'}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-100">
                            {collected ? sp?.name : '未收录藏品'}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              isLegendary
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {isLegendary ? '传说 / 幻之' : '稀有生态'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          📍 {sp?.habitatHint}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                        collected
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {collected ? '✓ 已激活' : '未收录'}
                    </span>
                  </div>

                  <div className="mt-3 rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-200">
                    🌟 永久全局增益：{col.bonusDescription}
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-500">
                    重复击败转化：生态精华 ×1 + {col.repeatEncounterEcologyPoints} 🌿 生态点数（不耗球）
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 子标签 2：特性图鉴 */}
      {subTab === 'traits' && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-100">✨ 先天特性图鉴</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              展示所有先天特性在 5 个品级下的具体数值加成，以及已解锁物种中可能觉醒该特性的宝可梦。
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {allTraits.map((trait) => {
              const allPoolSpecies = allSpecies.filter((sp) =>
                sp.innateTraitPool.includes(trait.id),
              );
              const unlockedPoolSpecies = allPoolSpecies.filter((sp) =>
                discoveredSpeciesIds.includes(sp.id),
              );

              return (
                <div
                  key={trait.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-100">
                          {trait.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {trait.description}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300">
                        {trait.effect.targetWork
                          ? `${WORK_CATEGORY_ICONS[trait.effect.targetWork]} ${WORK_CATEGORY_LABELS[trait.effect.targetWork]}`
                          : '🌐 全局工作生效'}
                      </span>
                    </div>

                    {/* 5 档品级具体效果 */}
                    <div className="mt-3 grid grid-cols-5 gap-1.5">
                      {QUALITY_TIER_ORDER.map((tier) => (
                        <div
                          key={tier}
                          className={`rounded-lg border px-2 py-1.5 text-center ${TIER_BADGE_CLASSES[tier]}`}
                        >
                          <div className="text-[10px] opacity-85">
                            {TIER_LABELS[tier]}
                          </div>
                          <div className="mt-0.5 font-mono text-xs font-bold">
                            {formatTraitTierValue(trait, tier)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 可能拥有该特性的已解锁宝可梦 */}
                  <div className="mt-3 border-t border-slate-800/80 pt-3 text-xs">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span>可能拥有该特性的已解锁宝可梦</span>
                      <span>
                        已解锁 {unlockedPoolSpecies.length} / {allPoolSpecies.length} 种
                      </span>
                    </div>
                    {unlockedPoolSpecies.length === 0 ? (
                      <div className="text-[11px] text-slate-500">
                        暂未解锁拥有此特性的宝可梦物种，继续探险以扩充图鉴！
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {unlockedPoolSpecies.map((sp) => (
                          <span
                            key={sp.id}
                            className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-200"
                          >
                            {sp.emoji} {sp.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 子标签 3：生态研究中心（仓库扩建 + 稀有兑换） */}
      {subTab === 'ecology' && (
        <section className="space-y-5 rounded-xl border border-emerald-500/25 bg-slate-900/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-100">🌿 无人区生态研究中心</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                在仓库将多余宝可梦放归自然可获得生态研究点数，可用于多次扩充宝可梦仓库容量，或兑换稀有携带护具、大师球与特训经验甜点。
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-bold text-emerald-300">
              可用生态点数：{ecologyPoints} 🌿
            </div>
          </div>

          {/* 生态点数扩充仓库专属卡片 */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">🏡</span>
                <h3 className="text-base font-bold text-emerald-200">
                  扩充宝可梦生态仓库 (+{ECOLOGY_WAREHOUSE_EXPANSION_STEP} 席位)
                </h3>
                <span className="rounded bg-slate-900/80 px-2 py-0.5 text-[11px] text-emerald-300">
                  已扩建 {ecologyWarehouseExpansions} 次
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                当前仓库上限：<strong className="text-white">{maxWarehouse}</strong> 席位。可消耗生态点数多次扩建保护区栖息空间，容纳更多高品级个体！
              </p>
            </div>

            <button
              type="button"
              disabled={!canExpandWarehouse}
              onClick={expandWarehouseWithEcologyPoints}
              className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                canExpandWarehouse
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'cursor-not-allowed bg-slate-800 text-slate-500'
              }`}
            >
              扩充仓库 +{ECOLOGY_WAREHOUSE_EXPANSION_STEP} 席位 (消耗 {warehouseExpansionCost} 🌿)
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {exchangeItems.map((item) => {
              const cost = item.ecologyExchangeCost ?? 0;
              const affordable = ecologyPoints >= cost;
              const owned = inventory[item.id] ?? 0;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-100">
                        {item.icon} {item.name}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${TIER_BADGE_CLASSES[item.tier]}`}
                      >
                        {TIER_LABELS[item.tier]}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">{item.description}</p>
                    {item.heldTrait && (
                      <div className="mt-1.5 text-xs text-emerald-300">
                        后天特性：{item.heldTrait.description}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs">
                    <span className="text-slate-500">当前持有：{owned}</span>
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => redeemEcologyItem(item.id)}
                      className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                        affordable
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                          : 'cursor-not-allowed bg-slate-800 text-slate-500'
                      }`}
                    >
                      兑换 ({cost} 🌿)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
