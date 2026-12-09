import { MasteryBadge } from '@/components/common/MasteryBadge';
import { SkillHeader } from '@/components/common/SkillHeader';
import { ITEMS_REGISTRY, SCAVENGING_SITES_REGISTRY, SPECIES_REGISTRY } from '@/data';
import {
  calculateScavengingStats,
  canPokemonPerformWork,
  getGlobalBonusSummary,
  getMasteryEntry,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import { formatSeconds } from '@/utils/format';

export function ScavengingPanel() {
  const scavSkill = useGameStore((s) => s.playerSkills.scavenging);
  const masteryById = useGameStore((s) => s.masteryById);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const collectedSpecialIds = useGameStore((s) => s.collectedSpecialIds);
  const psychicSchools = useGameStore((s) => s.psychicSchools);
  const buildings = useGameStore((s) => s.buildings);
  const activeWorkSlots = useGameStore((s) => s.activeWorkSlots);

  const assignFieldTask = useGameStore((s) => s.assignFieldTask);
  const stopWorkSlot = useGameStore((s) => s.stopWorkSlot);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const eligibleParty = partyUids
    .map((uid) => pokemonById[uid])
    .filter((p): p is NonNullable<typeof p> =>
      Boolean(p && canPokemonPerformWork(p, 'scavenging')),
    );

  const nowMs = Date.now();
  const globalBonuses = getGlobalBonusSummary(
    { partyUids, pokemonById, collectedSpecialIds, psychicSchools },
    'scavenging',
  );

  return (
    <div>
      <SkillHeader
        category="scavenging"
        subtitle="派遣恶系或一般系伙伴（如大牙狸、蛇纹熊、黑暗鸦家族）潜入遗迹与废墟拾荒。失败无生命惩罚，仅触发短暂惊扰冷却，极低概率发掘拾荒独有神物！"
      />

      {eligibleParty.length === 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <span>
            💡 当前主队中没有具备【拾荒寻宝】适性的宝可梦。前往翠绿林缘收服大牙狸或蛇纹熊后即可开启！
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('exploration')}
            className="rounded-lg bg-amber-500/25 px-3 py-1.5 font-semibold text-amber-100 hover:bg-amber-500/35"
          >
            前往无人区探险
          </button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {Object.values(SCAVENGING_SITES_REGISTRY).map((site) => {
          const locked = scavSkill.level < site.requiredPlayerLevel;
          const masteryEntry = getMasteryEntry(masteryById, site.id);
          const slotsHere = Object.values(activeWorkSlots).filter(
            (s) => s.category === 'scavenging' && s.taskId === site.id,
          );

          return (
            <div
              key={site.id}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                locked
                  ? 'border-slate-800/60 bg-slate-900/40 opacity-65'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{site.icon}</span>
                    <div>
                      <h3 className="text-base font-bold text-slate-100">{site.name}</h3>
                      <span className="text-xs text-slate-400">
                        基础耗时 {formatSeconds(site.baseDurationMs)} · 基础成功率{' '}
                        {Math.round(site.baseSuccessRate * 100)}% · 惊扰冷却{' '}
                        {formatSeconds(site.stunDurationMs)}
                      </span>
                    </div>
                  </div>
                  {locked && (
                    <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-300">
                      需拾荒 Lv.{site.requiredPlayerLevel}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-400">{site.description}</p>

                {/* 常规与独有掉落预览 */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {site.drops.map((d) => {
                    const item = ITEMS_REGISTRY[d.itemId];
                    return (
                      <span
                        key={d.itemId}
                        className="rounded-lg border border-slate-800 bg-slate-950/80 px-2 py-1 text-xs text-slate-200"
                      >
                        {item?.icon} {item?.name} ({Math.round(d.chance * 100)}%)
                      </span>
                    );
                  })}
                  {site.uniqueLoot.map((u) => {
                    const item = ITEMS_REGISTRY[u.itemId];
                    return (
                      <span
                        key={u.itemId}
                        className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-300"
                      >
                        ★ 独有：{item?.icon} {item?.name} ({(u.chance * 100).toFixed(1)}%)
                      </span>
                    );
                  })}
                </div>

                <MasteryBadge entryId={site.id} />

                {slotsHere.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
                    {slotsHere.map((slot) => {
                      const worker = pokemonById[slot.assignedPokemonUid];
                      if (!worker) return null;
                      const sp = SPECIES_REGISTRY[worker.speciesId];
                      const stats = calculateScavengingStats(
                        site,
                        worker,
                        nowMs,
                        scavSkill.level,
                        masteryEntry.level,
                        buildings,
                        globalBonuses,
                      );
                      const isStunned = (slot.stunRemainingMs ?? 0) > 0;
                      const pct = Math.min(
                        100,
                        Math.round((slot.progressMs / stats.effectiveDurationMs) * 100),
                      );

                      return (
                        <div
                          key={slot.slotId}
                          className="rounded-lg border border-slate-700 bg-slate-950/80 p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-emerald-300">
                              {sp?.emoji} {sp?.name} Lv.{worker.level}
                              <span className="ml-2 font-normal text-slate-400">
                                (成功率 {Math.round(stats.successRate * 100)}% ·{' '}
                                {formatSeconds(stats.effectiveDurationMs)}/次)
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => stopWorkSlot(slot.slotId)}
                              className="rounded bg-rose-500/20 px-2 py-0.5 text-[11px] text-rose-300 hover:bg-rose-500/30"
                            >
                              停止
                            </button>
                          </div>
                          {slot.pausedReason === 'starving' ? (
                            <div className="mt-1.5 text-[11px] text-rose-400">
                              ⚠️ 饱食度归零已暂停，补充口粮后恢复搜寻
                            </div>
                          ) : isStunned ? (
                            <div className="mt-1.5 text-[11px] text-amber-300">
                              💨 搜寻失手惊动了周围，冷静等待{' '}
                              {formatSeconds(slot.stunRemainingMs ?? 0)} 后继续...
                            </div>
                          ) : (
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full bg-emerald-500 transition-all duration-100"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {!locked && eligibleParty.length > 0 && (
                <div className="mt-4 border-t border-slate-800/80 pt-3">
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) assignFieldTask(e.target.value, site.id);
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200"
                  >
                    <option value="">+ 委派主队宝可梦至此聚落拾荒...</option>
                    {eligibleParty
                      .filter(
                        (p) => !slotsHere.some((s) => s.assignedPokemonUid === p.uid),
                      )
                      .map((p) => {
                        const sp = SPECIES_REGISTRY[p.speciesId];
                        return (
                          <option key={p.uid} value={p.uid}>
                            {sp?.emoji} {sp?.name} Lv.{p.level}{' '}
                            {p.assignedSlotId ? '(从当前岗位调派)' : '(空闲)'}
                          </option>
                        );
                      })}
                  </select>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
