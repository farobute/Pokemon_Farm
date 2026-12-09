import { useState } from 'react';
import { SkillHeader } from '@/components/common/SkillHeader';
import {
  EXPLORATION_ZONES_REGISTRY,
  ITEMS_REGISTRY,
  SPECIES_REGISTRY,
} from '@/data';
import {
  calculateCatchProbability,
  calculateSquadCombatPower,
  canDefeatWildPokemon,
  collectPokemonTraitModifiers,
  getGlobalBonusSummary,
  getGlobalBuildingSpeedBonusPct,
  QUALITY_TIER_ORDER,
  type CombatantSpec,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import type { QualityTier } from '@/types';
import {
  formatSeconds,
  TIER_LABELS,
  TYPE_BADGE_CLASSES,
  TYPE_LABELS,
  WORK_CATEGORY_ICONS,
} from '@/utils/format';

export function ExplorationPanel() {
  const explorationSkill = useGameStore((s) => s.playerSkills.exploration);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const inventory = useGameStore((s) => s.inventory);
  const buildings = useGameStore((s) => s.buildings);
  const discoveredSpeciesIds = useGameStore((s) => s.discoveredSpeciesIds);
  const collectedSpecialIds = useGameStore((s) => s.collectedSpecialIds);
  const psychicSchools = useGameStore((s) => s.psychicSchools);
  const activeExp = useGameStore((s) => s.activeExpeditions['main']);

  const expGlobal = getGlobalBonusSummary(
    { partyUids, pokemonById, collectedSpecialIds, psychicSchools },
    'exploration',
  );
  const autoCatchPolicy = useGameStore((s) => s.autoCatchPolicy);

  const startExpedition = useGameStore((s) => s.startExpedition);
  const stopExpedition = useGameStore((s) => s.stopExpedition);
  const updateAutoCatchPolicy = useGameStore((s) => s.updateAutoCatchPolicy);

  const zones = Object.values(EXPLORATION_ZONES_REGISTRY);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    activeExp?.zoneId ?? zones[0]!.id,
  );
  const [draftSquadUids, setDraftSquadUids] = useState<string[]>(
    activeExp?.squadPokemonUids ?? (partyUids[0] ? [partyUids[0]] : []),
  );

  const selectedZone =
    EXPLORATION_ZONES_REGISTRY[selectedZoneId] ?? zones[0]!;
  const zoneLocked = explorationSkill.level < selectedZone.requiredPlayerLevel;

  // 有效预览小队（若正在该区域探险则显示实际探险小队，否则使用勾选的草稿小队）
  const validDraftSquad = draftSquadUids.filter(
    (uid) => partyUids.includes(uid) && Boolean(pokemonById[uid]),
  );
  const previewSquadUids =
    activeExp && activeExp.zoneId === selectedZone.id
      ? activeExp.squadPokemonUids
      : validDraftSquad;

  const previewCombatSpecs: CombatantSpec[] = previewSquadUids
    .map((uid): CombatantSpec | null => {
      const p = pokemonById[uid];
      const sp = p ? SPECIES_REGISTRY[p.speciesId] : undefined;
      return p && sp ? { level: p.level, types: sp.types } : null;
    })
    .filter((x): x is CombatantSpec => x !== null);

  const pokeballItems = Object.values(ITEMS_REGISTRY).filter(
    (i) => i.category === 'pokeball',
  );
  const selectedBallDef = autoCatchPolicy.pokeballItemId
    ? ITEMS_REGISTRY[autoCatchPolicy.pokeballItemId]
    : null;

  const toggleDraftMember = (uid: string) => {
    setDraftSquadUids((prev) => {
      const clean = prev.filter((id) => partyUids.includes(id));
      if (clean.includes(uid)) {
        return clean.filter((id) => id !== uid);
      }
      if (clean.length >= 3) {
        return [...clean.slice(1), uid];
      }
      return [...clean, uid];
    });
  };

  // 计算当前活跃探险进度百分比
  let activeProgressPct = 0;
  let activeCycleMs = selectedZone.cycleDurationMs;
  if (activeExp) {
    const activeZone = EXPLORATION_ZONES_REGISTRY[activeExp.zoneId];
    if (activeZone && activeExp.squadPokemonUids.length > 0) {
      const now = Date.now();
      let speedSum = 0;
      for (const uid of activeExp.squadPokemonUids) {
        const m = pokemonById[uid];
        if (!m) continue;
        const mods = collectPokemonTraitModifiers(m, 'exploration', now);
        speedSum += (m.level - 1) * 1.0 + mods.speedPct;
      }
      const totalSpeed =
        speedSum / activeExp.squadPokemonUids.length +
        (explorationSkill.level - 1) * 1.5 +
        getGlobalBuildingSpeedBonusPct(buildings);
      activeCycleMs = Math.max(
        1000,
        Math.round(activeZone.cycleDurationMs / (1 + totalSpeed / 100)),
      );
      activeProgressPct = Math.min(
        100,
        Math.round((activeExp.progressMs / activeCycleMs) * 100),
      );
    }
  }

  return (
    <div>
      <SkillHeader
        category="exploration"
        subtitle="编组 1~3 只主队宝可梦探索无人区生态圈。能否击败野生宝可梦严格只由【等级 × 属性克制系数】确定性判定，击败后可按预设策略自动投球收服！"
      />

      {/* 当前运行中的探险状态横幅 */}
      {activeExp && (
        <div className="mb-5 rounded-xl border border-sky-500/35 bg-sky-500/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-sky-200">
                🧭 正在探索：
                {EXPLORATION_ZONES_REGISTRY[activeExp.zoneId]?.name}（周期{' '}
                {formatSeconds(activeCycleMs)}）
              </div>
              <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-300">
                小队成员：
                {activeExp.squadPokemonUids.map((uid) => {
                  const m = pokemonById[uid];
                  const sp = m ? SPECIES_REGISTRY[m.speciesId] : null;
                  return (
                    <span
                      key={uid}
                      className="rounded bg-slate-900/80 px-2 py-0.5 text-emerald-300"
                    >
                      {sp?.emoji} {sp?.name} Lv.{m?.level}
                    </span>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={stopExpedition}
              className="rounded-lg bg-rose-500/20 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
            >
              撤回探险小队
            </button>
          </div>
          {activeExp.pausedReason === 'starving' ? (
            <div className="mt-2.5 rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-200">
              ⚠️ 小队中有伙伴饱食度归零，探险已自动暂停！请补充口粮料理。
            </div>
          ) : (
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full bg-sky-400 transition-all duration-100"
                style={{ width: `${activeProgressPct}%` }}
              />
            </div>
          )}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-12">
        {/* 左侧：区域选择 + 编队 + 自动投球策略 */}
        <div className="space-y-4 xl:col-span-5">
          {/* 1. 区域列表 */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
            <h3 className="mb-2.5 text-sm font-bold text-slate-200">1. 选择生态探险区</h3>
            <div className="space-y-2">
              {zones.map((z) => {
                const locked = explorationSkill.level < z.requiredPlayerLevel;
                const isSelected = z.id === selectedZone.id;
                const isRunningHere = activeExp?.zoneId === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedZoneId(z.id)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    } ${locked ? 'opacity-60' : ''}`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                        <span>{z.icon}</span>
                        <span>{z.name}</span>
                        {isRunningHere && (
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
                            探索中
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        基础周期 {formatSeconds(z.cycleDurationMs)} · 消耗饱食{' '}
                        {z.satietyCostPerCycle} · +{z.pokemonExpReward} EXP
                      </div>
                    </div>
                    {locked && (
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                        需 Lv.{z.requiredPlayerLevel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. 小队编组 (1~3只) */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
            <h3 className="mb-1 text-sm font-bold text-slate-200">
              2. 组建探险小队 ({validDraftSquad.length} / 3 只主队伙伴)
            </h3>
            <p className="mb-2.5 text-xs text-slate-400">
              勾选 1~3 只主队伙伴协同出战，多属性搭配可大幅提高克制战力。
            </p>
            <div className="space-y-1.5">
              {partyUids.map((uid) => {
                const p = pokemonById[uid];
                if (!p) return null;
                const sp = SPECIES_REGISTRY[p.speciesId];
                const checked = validDraftSquad.includes(uid);
                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => toggleDraftMember(uid)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                      checked
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        readOnly
                        className="accent-emerald-500"
                      />
                      <span className="text-base">{sp?.emoji}</span>
                      <span className="font-semibold">{sp?.name}</span>
                      <span className="text-emerald-400">Lv.{p.level}</span>
                    </div>
                    <div className="flex gap-1">
                      {sp?.types.map((t) => (
                        <span
                          key={t}
                          className={`rounded border px-1.5 py-0.2 text-[10px] ${TYPE_BADGE_CLASSES[t]}`}
                        >
                          {TYPE_LABELS[t]}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={zoneLocked || validDraftSquad.length === 0}
              onClick={() => startExpedition(selectedZone.id, validDraftSquad)}
              className={`mt-3 w-full rounded-xl py-2.5 text-xs font-bold transition ${
                zoneLocked || validDraftSquad.length === 0
                  ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              {zoneLocked
                ? `需要农场主探险专精 Lv.${selectedZone.requiredPlayerLevel}`
                : activeExp?.zoneId === selectedZone.id
                  ? '更新小队并重新派遣至此区域'
                  : `派遣小队前往【${selectedZone.name}】`}
            </button>
          </div>

          {/* 3. 自动投球收服策略 */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200">3. 自动投球收服策略</h3>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={autoCatchPolicy.enabled}
                  onChange={(e) =>
                    updateAutoCatchPolicy({ enabled: e.target.checked })
                  }
                  className="accent-emerald-500"
                />
                <span className="font-semibold text-emerald-300">启用自动投球</span>
              </label>
            </div>

            <div className="mt-3 space-y-2.5">
              <div>
                <label className="mb-1 block text-slate-400">选用精灵球</label>
                <select
                  value={autoCatchPolicy.pokeballItemId ?? ''}
                  onChange={(e) =>
                    updateAutoCatchPolicy({
                      pokeballItemId: e.target.value || null,
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
                >
                  {pokeballItems.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.icon} {b.name} (捕获倍率 {b.pokeball?.catchPowerMultiplier}x · 库存:{' '}
                      {inventory[b.id] ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-300">仅收服尚未解锁图鉴的物种</span>
                <input
                  type="checkbox"
                  checked={autoCatchPolicy.onlyUncaughtSpecies}
                  onChange={(e) =>
                    updateAutoCatchPolicy({ onlyUncaughtSpecies: e.target.checked })
                  }
                  className="accent-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-slate-400">
                  最低先天特性品级过滤（低于此品级不耗球）
                </label>
                <select
                  value={autoCatchPolicy.minInnateTraitTier}
                  onChange={(e) =>
                    updateAutoCatchPolicy({
                      minInnateTraitTier: e.target.value as QualityTier,
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
                >
                  {QUALITY_TIER_ORDER.map((tier) => (
                    <option key={tier} value={tier}>
                      {TIER_LABELS[tier]} 及以上品级
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：区域生态详情与纯确定性战力判定预览 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 xl:col-span-7">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-slate-100">
              {selectedZone.icon} {selectedZone.name} · 野生宝可梦生态与确定性战力预览
            </h3>
            <p className="mt-1 text-xs text-slate-400">{selectedZone.description}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              <span className="text-slate-400">胜利副产物：</span>
              {selectedZone.bonusDrops.map((d) => {
                const item = ITEMS_REGISTRY[d.itemId];
                return (
                  <span
                    key={d.itemId}
                    className="rounded bg-slate-950 px-2 py-0.5 text-slate-300"
                  >
                    {item?.icon} {item?.name} ({Math.round(d.chance * 100)}%)
                  </span>
                );
              })}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {selectedZone.encounters.map((enc) => {
              const sp = SPECIES_REGISTRY[enc.speciesId];
              if (!sp) return null;

              const squadPower = calculateSquadCombatPower(
                previewCombatSpecs,
                { level: enc.maxLevel, types: sp.types },
                expGlobal.explorationPowerBonusPct,
              );
              const beatsMax = canDefeatWildPokemon(
                previewCombatSpecs,
                { level: enc.maxLevel, types: sp.types },
                expGlobal.explorationPowerBonusPct,
              );
              const beatsMin = canDefeatWildPokemon(
                previewCombatSpecs,
                { level: enc.minLevel, types: sp.types },
                expGlobal.explorationPowerBonusPct,
              );

              const ballMult = selectedBallDef?.pokeball?.catchPowerMultiplier ?? 1;
              const estCatchPct = Math.round(
                calculateCatchProbability(
                  enc.baseCatchRate,
                  ballMult,
                  squadPower,
                  enc.minLevel,
                  expGlobal.catchRateBonusPct,
                ) * 100,
              );
              const discovered = discoveredSpeciesIds.includes(sp.id);

              return (
                <div
                  key={enc.speciesId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-2xl">
                      {sp.emoji}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-100">{sp.name}</span>
                        <span className="text-xs font-semibold text-slate-400">
                          Lv.{enc.minLevel}~{enc.maxLevel}
                        </span>
                        {!discovered && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                            新图鉴!
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {sp.types.map((t) => (
                          <span
                            key={t}
                            className={`rounded border px-1.5 py-0.2 text-[10px] ${TYPE_BADGE_CLASSES[t]}`}
                          >
                            {TYPE_LABELS[t]}
                          </span>
                        ))}
                        <span className="ml-1 text-[11px] text-slate-500">
                          工作适性：
                          {sp.workCapabilities
                            .map((wc) => WORK_CATEGORY_ICONS[wc])
                            .join(' ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right text-xs">
                    <div
                      className={`inline-block rounded-lg border px-2.5 py-1 font-bold ${
                        beatsMax
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : beatsMin
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                            : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {beatsMax
                        ? `✓ 必定击败 (战力 ${squadPower} ≥ ${enc.maxLevel})`
                        : beatsMin
                          ? `△ 部分可胜 (战力 ${squadPower} vs Lv.${enc.minLevel}~${enc.maxLevel})`
                          : `✗ 战力不足 (战力 ${squadPower} < ${enc.minLevel})`}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      遭遇权重 {enc.weight}% · 当前球种捕获率约 {estCatchPct}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
