import { SkillHeader } from '@/components/common/SkillHeader';
import { BUILDINGS_REGISTRY, ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import {
  calculateWorkshopStats,
  canPokemonPerformWork,
  getBuildingLevel,
  hasRequiredItems,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import { formatSeconds } from '@/utils/format';

export function ConstructionPanel() {
  const playerSkills = useGameStore((s) => s.playerSkills);
  const buildings = useGameStore((s) => s.buildings);
  const inventory = useGameStore((s) => s.inventory);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const workshopAssistants = useGameStore((s) => s.workshopAssistants);
  const activeWorkshop = useGameStore((s) => s.activeWorkshop);

  const startBuildingUpgrade = useGameStore((s) => s.startBuildingUpgrade);
  const stopWorkshop = useGameStore((s) => s.stopWorkshop);
  const setWorkshopAssistant = useGameStore((s) => s.setWorkshopAssistant);

  const eligibleAssistants = partyUids
    .map((uid) => pokemonById[uid])
    .filter((p): p is NonNullable<typeof p> =>
      Boolean(p && canPokemonPerformWork(p, 'construction')),
    );

  const currentAssistantUid = workshopAssistants.construction ?? '';
  const nowMs = Date.now();
  const runningBuild =
    activeWorkshop?.category === 'construction' ? activeWorkshop : null;

  return (
    <div>
      <SkillHeader
        category="construction"
        subtitle="消耗原木与矿石扩建农场基础设施：提升主队 6 宠上限、开垦农田梯田、解锁高阶锻造工坊与料理厨房，以及建造全局加速风车！"
      />

      {/* 土木驻场协助槽 */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/75 p-4 text-xs">
        <div>
          <div className="text-sm font-bold text-slate-100">
            🏗️ 施工驻场协助槽（委派格斗/岩石/地面/钢/一般系伙伴可大幅缩短工期）
          </div>
          <div className="mt-0.5 text-slate-400">
            不驻派伙伴时也可由农场主独立施工建造。
          </div>
        </div>

        <select
          value={currentAssistantUid}
          onChange={(e) =>
            setWorkshopAssistant('construction', e.target.value || null)
          }
          className="min-w-[240px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200"
        >
          <option value="">未驻派施工伙伴</option>
          {eligibleAssistants.map((p) => {
            const sp = SPECIES_REGISTRY[p.speciesId];
            return (
              <option key={p.uid} value={p.uid}>
                {sp?.emoji} {sp?.name} Lv.{p.level}{' '}
                {p.currentSatiety <= 0 ? '[饥饿]' : `(饱食:${Math.round(p.currentSatiety)})`}
              </option>
            );
          })}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {Object.values(BUILDINGS_REGISTRY).map((bDef) => {
          const curLv = getBuildingLevel(buildings, bDef.id);
          const isMax = curLv >= bDef.maxLevel;
          const levelLocked =
            playerSkills.construction.level < bDef.requiredConstructionLevel;
          const nextCosts = !isMax ? bDef.costsByLevel[curLv] : undefined;
          const canAfford = nextCosts ? hasRequiredItems(inventory, nextCosts) : false;

          const baseBuildMs = bDef.baseBuildDurationMs * (curLv + 1);
          const wStats = calculateWorkshopStats(
            { playerSkills, buildings, workshopAssistants, pokemonById, partyUids },
            'construction',
            baseBuildMs,
            nowMs,
          );

          const isBuildingThis = runningBuild?.targetId === bDef.id;
          const pct = isBuildingThis
            ? Math.min(
                100,
                Math.round((runningBuild.progressMs / wStats.effectiveDurationMs) * 100),
              )
            : 0;

          return (
            <div
              key={bDef.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{bDef.icon}</span>
                    <div>
                      <h3 className="text-base font-bold text-slate-100">{bDef.name}</h3>
                      <span className="text-xs font-semibold text-emerald-300">
                        当前等级：Lv.{curLv} / {bDef.maxLevel}
                      </span>
                    </div>
                  </div>
                  {levelLocked && !isMax && (
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                      需建造 Lv.{bDef.requiredConstructionLevel}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-400">{bDef.description}</p>

                {!isMax && nextCosts && (
                  <div className="mt-3">
                    <div className="mb-1.5 text-[11px] text-slate-400">
                      升至 Lv.{curLv + 1} 所需建材（工期{' '}
                      {formatSeconds(wStats.effectiveDurationMs)}）：
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {nextCosts.map((c) => {
                        const item = ITEMS_REGISTRY[c.itemId];
                        const have = inventory[c.itemId] ?? 0;
                        const ok = have >= c.quantity;
                        return (
                          <span
                            key={c.itemId}
                            className={`rounded-lg border px-2.5 py-1 text-xs ${
                              ok
                                ? 'border-slate-700 bg-slate-950 text-slate-200'
                                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                            }`}
                          >
                            {item?.icon} {item?.name}：{have} / {c.quantity}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isBuildingThis && (
                  <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-xs text-amber-200">
                      <span>正在施工升级 ({pct}%)...</span>
                      <button
                        type="button"
                        onClick={stopWorkshop}
                        className="text-rose-300 hover:underline"
                      >
                        取消施工
                      </button>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-900">
                      <div
                        className="h-full bg-amber-400 transition-all duration-100"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-slate-800/80 pt-3">
                {isMax ? (
                  <div className="rounded-lg bg-emerald-500/10 py-2 text-center text-xs font-bold text-emerald-300">
                    ✓ 已达最高建筑等级
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={levelLocked || !canAfford || isBuildingThis}
                    onClick={() => startBuildingUpgrade(bDef.id)}
                    className={`w-full rounded-xl py-2 text-xs font-bold transition ${
                      !levelLocked && canAfford && !isBuildingThis
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'cursor-not-allowed bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isBuildingThis
                      ? '正在建造中...'
                      : curLv === 0
                        ? `建造 ${bDef.name} (Lv.1)`
                        : `升级至 Lv.${curLv + 1}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
