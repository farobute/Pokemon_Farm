import { MasteryBadge } from '@/components/common/MasteryBadge';
import { SkillHeader } from '@/components/common/SkillHeader';
import { GATHERING_TASKS_REGISTRY, ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import {
  calculatePokemonWorkStats,
  canPokemonPerformWork,
  getGlobalBonusSummary,
  getMasteryEntry,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import type { FieldWorkCategory } from '@/types';
import { formatSeconds, WORK_CATEGORY_LABELS } from '@/utils/format';

type NonFarmingFieldCategory = Exclude<
  FieldWorkCategory,
  'farming' | 'psychic' | 'scavenging'
>;

const SUBTITLES: Readonly<Record<NonFarmingFieldCategory, string>> = {
  foraging: '派遣草/虫/一般/妖精系伙伴搜索无人区林地，收集球果、树果与天然草药。',
  woodcutting: '委派草/格斗/一般系伙伴采伐林木，为农场基建与制造提供充足木材。',
  mining: '委派岩石/地面/钢/格斗系伙伴开采矿石与星辉晶洞（初期可先在翠绿林缘收服乌波或腕力开启！）。',
  fishing: '委派水/电系伙伴在溪流与深潭垂钓鲜美水产，为高级料理提供食材。',
};

export function GatheringPanel({ category }: { category: NonFarmingFieldCategory }) {
  const playerSkill = useGameStore((s) => s.playerSkills[category]);
  const masteryById = useGameStore((s) => s.masteryById);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const collectedSpecialIds = useGameStore((s) => s.collectedSpecialIds);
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
  const globalBonuses = getGlobalBonusSummary(
    { partyUids, pokemonById, collectedSpecialIds },
    category,
  );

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

      <div className="grid gap-4 md:grid-cols-2">
        {tasks.map((task) => {
          const locked = playerSkill.level < task.requiredPlayerLevel;
          const masteryEntry = getMasteryEntry(masteryById, task.id);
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
                      需技能 Lv.{task.requiredPlayerLevel}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-400">{task.description}</p>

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

                <MasteryBadge entryId={task.id} />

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
                        masteryEntry.level,
                        globalBonuses,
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
                        (p) => !slotsOnTask.some((s) => s.assignedPokemonUid === p.uid),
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
