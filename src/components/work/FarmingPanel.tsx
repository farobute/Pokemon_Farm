import { MasteryBadge } from '@/components/common/MasteryBadge';
import { SkillHeader } from '@/components/common/SkillHeader';
import { GATHERING_TASKS_REGISTRY, ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import {
  calculatePassiveFarmPlotStats,
  canPokemonPerformWork,
  getGlobalBonusSummary,
  getMasteryEntry,
  getMaxFarmPlots,
  normalizeFarmPlots,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import { formatDurationChinese } from '@/utils/format';

export function FarmingPanel() {
  const farmingSkill = useGameStore((s) => s.playerSkills.farming);
  const masteryById = useGameStore((s) => s.masteryById);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const collectedSpecialIds = useGameStore((s) => s.collectedSpecialIds);
  const buildings = useGameStore((s) => s.buildings);
  const farmPlotsRaw = useGameStore((s) => s.farmPlots);
  const farmSupervisorUid = useGameStore((s) => s.farmSupervisorUid);

  const plantFarmCrop = useGameStore((s) => s.plantFarmCrop);
  const harvestFarmPlot = useGameStore((s) => s.harvestFarmPlot);
  const harvestAllReadyPlots = useGameStore((s) => s.harvestAllReadyPlots);
  const setFarmSupervisor = useGameStore((s) => s.setFarmSupervisor);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const maxFarmPlots = getMaxFarmPlots(buildings);
  const plots = normalizeFarmPlots(farmPlotsRaw, maxFarmPlots);
  const crops = Object.values(GATHERING_TASKS_REGISTRY).filter(
    (t) => t.category === 'farming',
  );

  const eligibleSupervisors = partyUids
    .map((uid) => pokemonById[uid])
    .filter((p): p is NonNullable<typeof p> =>
      Boolean(p && canPokemonPerformWork(p, 'farming')),
    );

  const supervisor =
    farmSupervisorUid && partyUids.includes(farmSupervisorUid)
      ? (pokemonById[farmSupervisorUid] ?? null)
      : null;
  const supervisorSpecies = supervisor
    ? SPECIES_REGISTRY[supervisor.speciesId]
    : null;
  const supervisorStarving = Boolean(supervisor && supervisor.currentSatiety <= 0);

  const readyCount = plots.filter((p) => p.readyToHarvest && p.cropTaskId).length;
  const nowMs = Date.now();
  const farmGlobalBonuses = getGlobalBonusSummary(
    { partyUids, pokemonById, collectedSpecialIds },
    'farming',
  );

  return (
    <div>
      <SkillHeader
        category="farming"
        subtitle="长周期高产被动梯田系统（10~42分钟）：播种后无需宝可梦驻守即可自然生长；全农田仅设 1 个【园艺主管槽】，驻派 1 只伙伴即可统管增幅全部梯田并自动收获续种！"
      />

      {/* 唯一园艺主管槽卡片 */}
      <div className="mb-5 rounded-xl border border-emerald-500/25 bg-slate-900/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-100">
                🧑‍🌾 园艺主管槽 ({supervisor ? '1 / 1' : '0 / 1'})
              </h3>
              {supervisor && (
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                    supervisorStarving
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {supervisorStarving ? '饥饿暂停自动收获' : '自动收获与续种已开启'}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {supervisor && supervisorSpecies
                ? `当前主管：${supervisorSpecies.emoji} ${supervisorSpecies.name} Lv.${supervisor.level}（统管全部 ${maxFarmPlots} 块梯田：缩短生长周期、提高产量与双倍丰收率，仅在收获时消耗饱食度）`
                : '未派遣园艺主管时，作物依然会被动生长，成熟后停留在“待收获”状态由你手动点击收获。'}
            </p>
          </div>

          <select
            value={farmSupervisorUid ?? ''}
            onChange={(e) => setFarmSupervisor(e.target.value || null)}
            className="min-w-[240px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200"
          >
            <option value="">不驻派园艺主管（纯被动手动收获）</option>
            {eligibleSupervisors.map((p) => {
              const sp = SPECIES_REGISTRY[p.speciesId];
              return (
                <option key={p.uid} value={p.uid}>
                  {sp?.emoji} {sp?.name} Lv.{p.level}{' '}
                  {p.assignedSlotId && p.assignedSlotId !== 'farm:supervisor'
                    ? '(从当前岗位调任)'
                    : '(可用)'}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* 地块标题与一键收获栏 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-bold text-slate-200">
            🌱 生态梯田地块 ({maxFarmPlots} / 5 已开垦)
          </h3>
          {readyCount > 0 && (
            <button
              type="button"
              onClick={harvestAllReadyPlots}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
            >
              🌾 一键收获全部成熟地块 ({readyCount})
            </button>
          )}
        </div>

        {maxFarmPlots < 5 && (
          <button
            type="button"
            onClick={() => setActiveTab('construction')}
            className="text-xs text-emerald-400 hover:underline"
          >
            前往【农场建造】开垦更多梯田地块 →
          </button>
        )}
      </div>

      {/* 梯田地块网格 */}
      <div className="grid gap-4 lg:grid-cols-2">
        {plots.map((plot) => {
          const cropTask = plot.cropTaskId
            ? GATHERING_TASKS_REGISTRY[plot.cropTaskId]
            : null;
          const masteryEntry = cropTask
            ? getMasteryEntry(masteryById, cropTask.id)
            : null;
          const stats = cropTask
            ? calculatePassiveFarmPlotStats(
                cropTask,
                supervisor,
                nowMs,
                farmingSkill.level,
                masteryEntry?.level ?? 1,
                buildings,
                farmGlobalBonuses,
              )
            : null;

          const pct =
            cropTask && stats
              ? plot.readyToHarvest
                ? 100
                : Math.min(
                    100,
                    Math.round((plot.progressMs / stats.effectiveDurationMs) * 100),
                  )
              : 0;
          const remainingMs =
            cropTask && stats && !plot.readyToHarvest
              ? Math.max(0, stats.effectiveDurationMs - plot.progressMs)
              : 0;

          return (
            <div
              key={plot.plotIndex}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/75 p-4"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <span className="text-sm font-bold text-emerald-300">
                    梯田地块 #{plot.plotIndex + 1}
                  </span>
                  {cropTask && (
                    <button
                      type="button"
                      onClick={() => plantFarmCrop(plot.plotIndex, null)}
                      className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                    >
                      清空休耕
                    </button>
                  )}
                </div>

                {cropTask && stats ? (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-100">
                        {cropTask.icon} {cropTask.name}
                      </span>
                      <span className="text-slate-400">
                        {plot.readyToHarvest
                          ? '✨ 已成熟，等待收获！'
                          : `剩余 ${formatDurationChinese(remainingMs)}`}
                      </span>
                    </div>

                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full transition-all duration-200 ${
                          plot.readyToHarvest ? 'bg-amber-400' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                      {cropTask.drops.map((d) => {
                        const item = ITEMS_REGISTRY[d.itemId];
                        const minOut = Math.max(
                          1,
                          Math.round(d.minQty * stats.yieldMultiplier),
                        );
                        const maxOut = Math.max(
                          1,
                          Math.round(d.maxQty * stats.yieldMultiplier),
                        );
                        return (
                          <span
                            key={d.itemId}
                            className="rounded border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-slate-300"
                          >
                            {item?.icon} {item?.name} ×{minOut}~{maxOut}
                          </span>
                        );
                      })}
                      <span className="rounded border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-slate-400">
                        单轮周期 {formatDurationChinese(stats.effectiveDurationMs)}
                        {stats.doubleDropChance > 0 &&
                          ` · 双倍 ${Math.round(stats.doubleDropChance * 100)}%`}
                      </span>
                    </div>

                    <MasteryBadge entryId={cropTask.id} />

                    {plot.readyToHarvest && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => harvestFarmPlot(plot.plotIndex, true)}
                          className="flex-1 rounded-lg bg-amber-500 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                        >
                          🌾 收获并自动续种
                        </button>
                        <button
                          type="button"
                          onClick={() => harvestFarmPlot(plot.plotIndex, false)}
                          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
                        >
                          仅收获
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 text-xs text-slate-400">
                    当前地块休耕中，选择一种作物播种（播种后即刻被动生长）：
                  </div>
                )}
              </div>

              {/* 更换作物选择器 */}
              <div className="mt-3 border-t border-slate-800/80 pt-3">
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      plantFarmCrop(plot.plotIndex, e.target.value);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
                >
                  <option value="">
                    {cropTask ? '改种其他作物（将重置当前进度）...' : '+ 选择作物播种...'}
                  </option>
                  {crops.map((c) => {
                    const locked = farmingSkill.level < c.requiredPlayerLevel;
                    return (
                      <option key={c.id} value={c.id} disabled={locked}>
                        {c.icon} {c.name}（基础 {formatDurationChinese(c.baseDurationMs)}）
                        {locked ? ` [需种植技能 Lv.${c.requiredPlayerLevel}]` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
