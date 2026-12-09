import { MasteryBadge } from '@/components/common/MasteryBadge';
import { SkillHeader } from '@/components/common/SkillHeader';
import { ITEMS_REGISTRY, PSYCHIC_SCHOOLS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import {
  calculatePokemonWorkStats,
  canPokemonPerformWork,
  getGlobalBonusSummary,
  getMasteryEntry,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import { formatSeconds } from '@/utils/format';

export function PsychicPanel() {
  const psychicSkill = useGameStore((s) => s.playerSkills.psychic);
  const masteryById = useGameStore((s) => s.masteryById);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const collectedSpecialIds = useGameStore((s) => s.collectedSpecialIds);
  const psychicSchools = useGameStore((s) => s.psychicSchools);
  const buildings = useGameStore((s) => s.buildings);
  const inventory = useGameStore((s) => s.inventory);
  const activeWorkSlots = useGameStore((s) => s.activeWorkSlots);

  const assignFieldTask = useGameStore((s) => s.assignFieldTask);
  const stopWorkSlot = useGameStore((s) => s.stopWorkSlot);
  const rerollPsychicSlot = useGameStore((s) => s.rerollPsychicSlot);
  const upgradePsychicSlot = useGameStore((s) => s.upgradePsychicSlot);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const eligibleParty = partyUids
    .map((uid) => pokemonById[uid])
    .filter((p): p is NonNullable<typeof p> =>
      Boolean(p && canPokemonPerformWork(p, 'psychic')),
    );

  const nowMs = Date.now();
  const globalBonuses = getGlobalBonusSummary(
    { partyUids, pokemonById, collectedSpecialIds, psychicSchools },
    'psychic',
  );

  return (
    <div>
      <SkillHeader
        category="psychic"
        subtitle="派遣超能力、幽灵、妖精系或波导特化种（如拉鲁拉丝、鬼斯、利欧路家族）进行能力共鸣冥想，产出灵能碎片以洗练、升级全农场永久全局增益词条！"
      />

      {eligibleParty.length === 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <span>
            💡 当前主队中没有具备【超能力共鸣】适性的宝可梦。前往碎岩山麓（鬼斯、利欧路）或碧波河湾（拉鲁拉丝）收服后即可开启！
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

      <div className="grid gap-5 lg:grid-cols-2">
        {Object.values(PSYCHIC_SCHOOLS_REGISTRY).map((school) => {
          const locked = psychicSkill.level < school.requiredPlayerLevel;
          const masteryEntry = getMasteryEntry(masteryById, school.id);
          const shardDef = ITEMS_REGISTRY[school.shardItemId];
          const shardCount = inventory[school.shardItemId] ?? 0;
          const schoolState = psychicSchools[school.id] ?? {
            schoolId: school.id,
            slotRanks: [0, 0, 0],
          };

          const slotsHere = Object.values(activeWorkSlots).filter(
            (s) => s.category === 'psychic' && s.taskId === school.id,
          );

          return (
            <div
              key={school.id}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                locked
                  ? 'border-slate-800/60 bg-slate-900/40 opacity-65'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{school.icon}</span>
                    <div>
                      <h3 className="text-base font-bold text-slate-100">{school.name}</h3>
                      <span className="text-xs text-slate-400">
                        基础周期 {formatSeconds(school.baseDurationMs)} · 产出{' '}
                        {shardDef?.icon} {shardDef?.name} ×{school.shardQtyRange[0]}~
                        {school.shardQtyRange[1]}（持有：{shardCount}）
                      </span>
                    </div>
                  </div>
                  {locked && (
                    <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-300">
                      需超能力 Lv.{school.requiredPlayerLevel}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-400">{school.description}</p>

                <MasteryBadge entryId={school.id} />

                {/* 全局词条洗练与升级区 */}
                <div className="mt-3 space-y-2 rounded-xl border border-purple-500/20 bg-slate-950/60 p-3 text-xs">
                  <div className="font-semibold text-purple-300">
                    ✨ 全局共鸣词条（消耗 {shardDef?.icon} {shardDef?.name} 解锁/洗练/强化）
                  </div>
                  {school.modifierSlots.map((slotDef) => {
                    const rank = schoolState.slotRanks[slotDef.slotIndex] ?? 0;
                    const currentVal = Number((slotDef.valuePerRank * rank).toFixed(1));
                    const canReroll = shardCount >= slotDef.rerollShardCost;
                    const canUpgrade =
                      rank < 5 && shardCount >= slotDef.upgradeShardCost;

                    return (
                      <div
                        key={slotDef.slotIndex}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-2"
                      >
                        <div>
                          <div className="font-semibold text-slate-200">
                            {slotDef.label}{' '}
                            <span
                              className={
                                rank > 0 ? 'text-emerald-300' : 'text-slate-500'
                              }
                            >
                              {rank > 0 ? `+${currentVal}%` : '未解锁'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            当前档位：{rank} / 5 档（每档 +{slotDef.valuePerRank}%）
                          </div>
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={!canReroll}
                            onClick={() =>
                              rerollPsychicSlot(school.id, slotDef.slotIndex)
                            }
                            className={`rounded px-2 py-1 text-[11px] font-semibold transition ${
                              canReroll
                                ? 'bg-purple-600/80 text-white hover:bg-purple-500'
                                : 'cursor-not-allowed bg-slate-800 text-slate-500'
                            }`}
                          >
                            {rank === 0 ? '随机激活' : '洗练'} ({slotDef.rerollShardCost})
                          </button>
                          {rank < 5 && (
                            <button
                              type="button"
                              disabled={!canUpgrade}
                              onClick={() =>
                                upgradePsychicSlot(school.id, slotDef.slotIndex)
                              }
                              className={`rounded px-2 py-1 text-[11px] font-semibold transition ${
                                canUpgrade
                                  ? 'bg-emerald-600/80 text-white hover:bg-emerald-500'
                                  : 'cursor-not-allowed bg-slate-800 text-slate-500'
                              }`}
                            >
                              +1档 ({slotDef.upgradeShardCost})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 正在冥想共鸣的宝可梦 */}
                {slotsHere.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
                    {slotsHere.map((slot) => {
                      const worker = pokemonById[slot.assignedPokemonUid];
                      if (!worker) return null;
                      const sp = SPECIES_REGISTRY[worker.speciesId];
                      const stats = calculatePokemonWorkStats(
                        worker,
                        'psychic',
                        school.baseDurationMs,
                        school.satietyCostPerAction,
                        nowMs,
                        psychicSkill.level,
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
                          className="rounded-lg border border-purple-500/30 bg-slate-950/80 p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-purple-300">
                              {sp?.emoji} {sp?.name} Lv.{worker.level} (
                              {formatSeconds(stats.effectiveDurationMs)}/次)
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
                              ⚠️ 饱食度归零已暂停，补充口粮后恢复共鸣
                            </div>
                          ) : (
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full bg-purple-500 transition-all duration-100"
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
                      if (e.target.value) assignFieldTask(e.target.value, school.id);
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200"
                  >
                    <option value="">+ 委派伙伴共鸣此流派...</option>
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
