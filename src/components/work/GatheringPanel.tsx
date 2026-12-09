import { SkillHeader } from '@/components/common/SkillHeader';
import { GATHERING_TASKS_REGISTRY, ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import {
  calculatePokemonWorkStats,
  canPokemonPerformWork,
  getMaxFarmPlots,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import type { FieldWorkCategory } from '@/types';
import { formatSeconds, WORK_CATEGORY_LABELS } from '@/utils/format';

const SUBTITLES: Readonly<Record<FieldWorkCategory, string>> = {
  foraging: '派遣草/虫/一般/妖精系伙伴搜索无人区林地，收集球果、树果与天然草药。',
  farming: '在已开垦的生态梯田地块中委派草/水/地面系伙伴培育高产谷物与珍稀果实。',
  woodcutting: '委派草/格斗/一般系伙伴采伐林木，为农场基建与制造提供充足木材。',
  mining: '委派岩石/地面/钢/格斗系伙伴开采矿石与星辉晶洞（初期可先在翠绿林缘收服乌波或腕力开启！）。',
  fishing: '委派水/电系伙伴在溪流与深潭垂钓鲜美水产，为高级料理提供食材。',
};

export function GatheringPanel({ category }: { category: FieldWorkCategory }) {
  const playerSkill = useGameStore((s) => s.playerSkills[category]);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const buildings = useGameStore((s) => s.buildings);
  const activeWorkSlots = useGameStore((s) => s.activeWorkSlots);
  const assignFieldTask = useGameStore((s) => s.assignFieldTask);
  const stopWorkSlot = useGameStore((s) => s.stopWorkSlot);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const tasks = Object.values(GATHERING_TASKS_REGISTRY).filter(
    (t) => t.category === category,
  );

  const eligibleParty = partyUids
    .map((uid) => pokemonById[uid])
    .filter((p): p is NonNullable<typeof p> =>
      Boolean(p && canPokemonPerformWork(p, category)),
    );

  const nowMs = Date.now();
  const maxFarmPlots = getMaxFarmPlots(buildings);

  return (
    <div>
      <SkillHeader category={category} subtitle={SUBTITLES[category]} />

      {eligibleParty.length === 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <span>
            💡 当前主队中没有具备【{WORK_CATEGORY_LABELS[category]}】适性的宝可梦。前往【无人区探险】（如翠绿林缘收服乌波、大牙狸或腕力）并将它们编入主队即可开启此工作！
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

      {/* 农田种植专属：多地块并行管理视图 */}
      {category === 'farming' ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200">
              🌱 农场生态梯田地块 ({maxFarmPlots} / 5 已开垦)
            </h3>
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

          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: maxFarmPlots }).map((_, plotIdx) => {
              const slotId = `farm:${plotIdx}`;
              const activeSlot = activeWorkSlots[slotId];
              const activeTask = activeSlot
                ? GATHERING_TASKS_REGISTRY[activeSlot.taskId]
                : null;
              const worker = activeSlot
                ? pokemonById[activeSlot.assignedPokemonUid]
                : null;
              const workerSp = worker ? SPECIES_REGISTRY[worker.speciesId] : null;

              const stats =
                worker && activeTask
                  ? calculatePokemonWorkStats(
                      worker,
                      'farming',
                      activeTask.baseDurationMs,
                      activeTask.satietyCostPerAction,
                      nowMs,
                      playerSkill.level,
                      buildings,
                    )
                  : null;

              const progressPct =
                activeSlot && stats
                  ? Math.min(
                      100,
                      Math.round((activeSlot.progressMs / stats.effectiveDurationMs) * 100),
                    )
                  : 0;

              return (
                <div
                  key={slotId}
                  className="rounded-xl border border-slate-800 bg-slate-900/75 p-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <span className="text-sm font-bold text-emerald-300">
                      梯田地块 #{plotIdx + 1}
                    </span>
                    {activeSlot && (
                      <button
                        type="button"
                        onClick={() => stopWorkSlot(slotId)}
                        className="rounded-lg bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/25"
                      >
                        停止耕作
                      </button>
                    )}
                  </div>

                  {activeSlot && activeTask && worker && stats ? (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-100">
                          {activeTask.icon} {activeTask.name} · 耕作伙伴：{workerSp?.emoji}{' '}
                          {workerSp?.name} (Lv.{worker.level})
                        </span>
                        <span className="text-slate-400">
                          周期 {formatSeconds(stats.effectiveDurationMs)}
                          {stats.doubleDropChance > 0 &&
                            ` · 双倍 ${Math.round(stats.doubleDropChance * 100)}%`}
                        </span>
                      </div>
                      {activeSlot.pausedReason === 'starving' ? (
                        <div className="mt-2 rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs text-rose-300">
                          ⚠️ {workerSp?.name} 饱食度耗尽已暂停，请补充口粮！
                        </div>
                      ) : (
                        <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-emerald-500 transition-all duration-100"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 text-xs text-slate-400">
                      地块空闲中，在下方选择作物与主队伙伴开始培育：
                    </div>
                  )}

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {tasks.map((task) => {
                      const locked = playerSkill.level < task.requiredPlayerLevel;
                      return (
                        <div
                          key={task.id}
                          className={`rounded-lg border p-2.5 text-xs ${
                            locked
                              ? 'border-slate-800/60 bg-slate-950/30 opacity-60'
                              : 'border-slate-800 bg-slate-950/70'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold text-slate-200">
                            <span>
                              {task.icon} {task.name}
                            </span>
                            {locked && (
                              <span className="text-[10px] text-amber-400">
                                需 Lv.{task.requiredPlayerLevel}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-400">
                            产出：
                            {task.drops
                              .map((d) => ITEMS_REGISTRY[d.itemId]?.name ?? d.itemId)
                              .join('、')}
                          </div>
                          {!locked && eligibleParty.length > 0 && (
                            <select
                              value=""
                              onChange={(e) => {
                                if (e.target.value) {
                                  assignFieldTask(e.target.value, task.id, plotIdx);
                                }
                              }}
                              className="mt-2 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                            >
                              <option value="">指派伙伴耕作此作物...</option>
                              {eligibleParty.map((p) => {
                                const sp = SPECIES_REGISTRY[p.speciesId];
                                return (
                                  <option key={p.uid} value={p.uid}>
                                    {sp?.emoji} {sp?.name} Lv.{p.level}{' '}
                                    {p.assignedSlotId ? '(切换岗位)' : '(空闲)'}
                                  </option>
                                );
                              })}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* 采集 / 伐木 / 采矿 / 钓鱼 通用工作节点卡片 */
        <div className="grid gap-4 md:grid-cols-2">
          {tasks.map((task) => {
            const locked = playerSkill.level < task.requiredPlayerLevel;
            const slotsOnTask = Object.values(activeWorkSlots).filter(
              (s) => s.taskId === task.id,
            );

            return (
              <div
                key={task.id}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  locked
                    ? 'border-slate-800/60 bg-slate-900/40 opacity-65'
                    : 'border-slate-800 bg-slate-900/80'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{task.icon}</span>
                      <div>
                        <h3 className="text-base font-bold text-slate-100">{task.name}</h3>
                        <span className="text-xs text-slate-400">
                          基础耗时 {formatSeconds(task.baseDurationMs)} · 饱食消耗{' '}
                          {task.satietyCostPerAction} · +{task.pokemonExpReward} EXP
                        </span>
                      </div>
                    </div>
                    {locked && (
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-300">
                        需专精 Lv.{task.requiredPlayerLevel}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-slate-400">{task.description}</p>

                  {/* 掉落物预览 */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {task.drops.map((d) => {
                      const item = ITEMS_REGISTRY[d.itemId];
                      return (
                        <span
                          key={d.itemId}
                          className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-xs text-slate-200"
                        >
                          {item?.icon} {item?.name} ×
                          {d.minQty === d.maxQty ? d.minQty : `${d.minQty}~${d.maxQty}`}{' '}
                          <span className="text-slate-500">
                            ({Math.round(d.chance * 100)}%)
                          </span>
                        </span>
                      );
                    })}
                  </div>

                  {/* 当前在此节点工作的宝可梦进度列表 */}
                  {slotsOnTask.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
                      {slotsOnTask.map((slot) => {
                        const worker = pokemonById[slot.assignedPokemonUid];
                        if (!worker) return null;
                        const sp = SPECIES_REGISTRY[worker.speciesId];
                        const stats = calculatePokemonWorkStats(
                          worker,
                          category,
                          task.baseDurationMs,
                          task.satietyCostPerAction,
                          nowMs,
                          playerSkill.level,
                          buildings,
                        );
                        const pct = Math.min(
                          100,
                          Math.round((slot.progressMs / stats.effectiveDurationMs) * 100),
                        );

                        return (
                          <div
                            key={slot.slotId}
                            className="rounded-lg border border-emerald-500/25 bg-slate-950/80 p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-emerald-300">
                                {sp?.emoji} {sp?.name} Lv.{worker.level}
                                <span className="ml-2 font-normal text-slate-400">
                                  ({formatSeconds(stats.effectiveDurationMs)}/次
                                  {stats.doubleDropChance > 0
                                    ? ` · 双倍 ${Math.round(stats.doubleDropChance * 100)}%`
                                    : ''}
                                  )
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
                              <div className="mt-1.5 text-[11px] font-medium text-rose-400">
                                ⚠️ 饱食度归零已暂停，补充料理后将自动恢复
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

                {/* 委派选择器 */}
                {!locked && eligibleParty.length > 0 && (
                  <div className="mt-4 border-t border-slate-800/80 pt-3">
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) assignFieldTask(e.target.value, task.id);
                      }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="">+ 委派主队宝可梦至此岗位...</option>
                      {eligibleParty
                        .filter(
                          (p) =>
                            !slotsOnTask.some((s) => s.assignedPokemonUid === p.uid),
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
      )}
    </div>
  );
}
