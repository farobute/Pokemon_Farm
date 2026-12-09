import { MasteryBadge } from '@/components/common/MasteryBadge';
import { SkillHeader } from '@/components/common/SkillHeader';
import {
  BUILDINGS_REGISTRY,
  ITEMS_REGISTRY,
  RECIPES_REGISTRY,
  SPECIES_REGISTRY,
} from '@/data';
import {
  calculateWorkshopStats,
  canPokemonPerformWork,
  getBuildingLevel,
  getMasteryEntry,
  hasRequiredItems,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import {
  formatSeconds,
  TIER_BADGE_CLASSES,
  TIER_LABELS,
} from '@/utils/format';

export function WorkshopPanel({ category }: { category: 'crafting' | 'cooking' }) {
  const playerSkills = useGameStore((s) => s.playerSkills);
  const masteryById = useGameStore((s) => s.masteryById);
  const buildings = useGameStore((s) => s.buildings);
  const inventory = useGameStore((s) => s.inventory);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const workshopAssistants = useGameStore((s) => s.workshopAssistants);
  const activeWorkshop = useGameStore((s) => s.activeWorkshop);

  const startWorkshopRecipe = useGameStore((s) => s.startWorkshopRecipe);
  const stopWorkshop = useGameStore((s) => s.stopWorkshop);
  const setWorkshopAssistant = useGameStore((s) => s.setWorkshopAssistant);

  const recipes = Object.values(RECIPES_REGISTRY).filter(
    (r) => r.category === category,
  );

  const eligibleAssistants = partyUids
    .map((uid) => pokemonById[uid])
    .filter((p): p is NonNullable<typeof p> =>
      Boolean(p && canPokemonPerformWork(p, category)),
    );

  const currentAssistantUid = workshopAssistants[category] ?? '';
  const nowMs = Date.now();

  const wStatsSample = calculateWorkshopStats(
    { playerSkills, buildings, workshopAssistants, pokemonById, partyUids },
    category,
    1000,
    nowMs,
  );

  const runningHere = activeWorkshop?.category === category ? activeWorkshop : null;
  const runningRecipe = runningHere ? RECIPES_REGISTRY[runningHere.targetId] : null;
  const runningStats = runningRecipe
    ? calculateWorkshopStats(
        { playerSkills, buildings, workshopAssistants, pokemonById, partyUids },
        category,
        runningRecipe.durationMs,
        nowMs,
        getMasteryEntry(masteryById, runningRecipe.id).level,
      )
    : null;
  const runningPct =
    runningHere && runningStats
      ? Math.min(
          100,
          Math.round((runningHere.progressMs / runningStats.effectiveDurationMs) * 100),
        )
      : 0;

  return (
    <div>
      <SkillHeader
        category={category}
        subtitle={
          category === 'crafting'
            ? '由农场主直接排队将球果、木材与矿石加工为精灵球与携带道具；驻派火/电/钢系伙伴可显著加速并触发双倍产出！'
            : '由农场主直接排队烹制树果与水产料理（回饱食、限时放大先天特性或直接加经验）；驻派火/超能/妖精系伙伴可提供炉火加速！'
        }
      />

      {/* 驻场宝可梦协助槽 */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/75 p-4 text-xs">
        <div>
          <div className="text-sm font-bold text-slate-100">
            🤝 工坊驻场协助槽（可选，不驻派也可直接制作）
          </div>
          <div className="mt-0.5 text-slate-400">
            当前总工坊加速：<strong className="text-emerald-300">+{wStatsSample.speedBonusPct}%</strong>
            {wStatsSample.doubleOutputChance > 0 && (
              <span className="ml-3">
                驻场双倍产出率：
                <strong className="text-amber-300">
                  {Math.round(wStatsSample.doubleOutputChance * 100)}%
                </strong>
              </span>
            )}
          </div>
        </div>

        <select
          value={currentAssistantUid}
          onChange={(e) =>
            setWorkshopAssistant(category, e.target.value || null)
          }
          className="min-w-[240px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200"
        >
          <option value="">未驻派伙伴（仅农场主独立制作）</option>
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

      {/* 正在运行的工坊队列进度条 */}
      {runningHere && runningRecipe && runningStats && (
        <div className="mb-5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-sm font-bold text-amber-200">
              ⚙️ 正在制作：{runningRecipe.name}（单次{' '}
              {formatSeconds(runningStats.effectiveDurationMs)} · 剩余次数：
              {runningHere.remainingCount === null ? '持续至材料耗尽' : runningHere.remainingCount}
              ）
            </span>
            <button
              type="button"
              onClick={stopWorkshop}
              className="rounded-lg bg-rose-500/20 px-3 py-1 font-semibold text-rose-200 hover:bg-rose-500/30"
            >
              停止队列
            </button>
          </div>
          <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full bg-amber-400 transition-all duration-100"
              style={{ width: `${runningPct}%` }}
            />
          </div>
        </div>
      )}

      {/* 配方卡片网格 */}
      <div className="grid gap-4 md:grid-cols-2">
        {recipes.map((recipe) => {
          const outItem = ITEMS_REGISTRY[recipe.output.itemId];
          const levelLocked =
            playerSkills[category].level < recipe.requiredPlayerLevel;
          const reqBld = recipe.requiredBuildingId
            ? BUILDINGS_REGISTRY[recipe.requiredBuildingId]
            : null;
          const bldLocked =
            recipe.requiredBuildingId !== undefined &&
            getBuildingLevel(buildings, recipe.requiredBuildingId) <
              (recipe.requiredBuildingLevel ?? 1);
          const locked = levelLocked || bldLocked;
          const canAfford = hasRequiredItems(inventory, recipe.inputs);

          const effStats = calculateWorkshopStats(
            { playerSkills, buildings, workshopAssistants, pokemonById, partyUids },
            category,
            recipe.durationMs,
            nowMs,
            getMasteryEntry(masteryById, recipe.id).level,
          );

          return (
            <div
              key={recipe.id}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                locked
                  ? 'border-slate-800/60 bg-slate-900/40 opacity-65'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{outItem?.icon ?? '📦'}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-100">
                          {recipe.name}
                        </h3>
                        {outItem && (
                          <span
                            className={`rounded border px-1.5 py-0.2 text-[10px] font-semibold ${TIER_BADGE_CLASSES[outItem.tier]}`}
                          >
                            {TIER_LABELS[outItem.tier]}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        耗时 {formatSeconds(effStats.effectiveDurationMs)} · +
                        {recipe.playerExpReward} 技能EXP · 当前拥有{' '}
                        <strong className="text-slate-200">
                          {inventory[recipe.output.itemId] ?? 0}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 text-[11px]">
                    {levelLocked && (
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">
                        需技能 Lv.{recipe.requiredPlayerLevel}
                      </span>
                    )}
                    {bldLocked && reqBld && (
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">
                        需{reqBld.name} Lv.{recipe.requiredBuildingLevel ?? 1}
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-2 text-xs text-slate-400">{outItem?.description}</p>
                {outItem?.heldTrait && (
                  <div className="mt-1 text-xs text-emerald-300">
                    携带后天特性：{outItem.heldTrait.description}
                  </div>
                )}

                {/* 原料清单 */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {recipe.inputs.map((inp) => {
                    const item = ITEMS_REGISTRY[inp.itemId];
                    const have = inventory[inp.itemId] ?? 0;
                    const ok = have >= inp.quantity;
                    return (
                      <span
                        key={inp.itemId}
                        className={`rounded-lg border px-2.5 py-1 text-xs ${
                          ok
                            ? 'border-slate-700 bg-slate-950 text-slate-200'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                        }`}
                      >
                        {item?.icon} {item?.name}：{have} / {inp.quantity}
                      </span>
                    );
                  })}
                </div>

                <MasteryBadge entryId={recipe.id} />
              </div>

              {!locked && (
                <div className="mt-4 flex gap-2 border-t border-slate-800/80 pt-3 text-xs">
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => startWorkshopRecipe(recipe.id, 1)}
                    className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                      canAfford
                        ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                        : 'cursor-not-allowed bg-slate-900 text-slate-600'
                    }`}
                  >
                    制作 ×1
                  </button>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => startWorkshopRecipe(recipe.id, 10)}
                    className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                      canAfford
                        ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                        : 'cursor-not-allowed bg-slate-900 text-slate-600'
                    }`}
                  >
                    制作 ×10
                  </button>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => startWorkshopRecipe(recipe.id, null)}
                    className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                      canAfford
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'cursor-not-allowed bg-slate-900 text-slate-600'
                    }`}
                  >
                    持续制作 (∞)
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
