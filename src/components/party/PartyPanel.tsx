import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  EXPLORATION_ZONES_REGISTRY,
  GATHERING_TASKS_REGISTRY,
  INNATE_TRAITS_REGISTRY,
  ITEMS_REGISTRY,
  PSYCHIC_SCHOOLS_REGISTRY,
  SCAVENGING_SITES_REGISTRY,
  SPECIES_REGISTRY,
  TEAM_AURAS_REGISTRY,
} from '@/data';
import {
  getActivePartyTeamAuras,
  getAvailableEvolutionTarget,
  getGlobalBonusSummary,
  getGlobalBuildingSpeedBonusPct,
  getMaxPartyCapacity,
  getRequiredExpForNextLevel,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import type { PokemonInstance } from '@/types';
import {
  formatDurationChinese,
  TIER_BADGE_CLASSES,
  TIER_LABELS,
  TYPE_BADGE_CLASSES,
  TYPE_LABELS,
  WORK_CATEGORY_ICONS,
  WORK_CATEGORY_LABELS,
} from '@/utils/format';

function describeAssignment(
  poke: PokemonInstance,
  activeWorkSlots: ReturnType<typeof useGameStore.getState>['activeWorkSlots'],
  activeExpeditions: ReturnType<typeof useGameStore.getState>['activeExpeditions'],
): { text: string; starving: boolean } {
  const slotId = poke.assignedSlotId;
  if (!slotId) return { text: '空闲待命', starving: poke.currentSatiety <= 0 };

  if (slotId === 'expedition:main') {
    const exp = activeExpeditions['main'];
    const zone = exp ? EXPLORATION_ZONES_REGISTRY[exp.zoneId] : undefined;
    return {
      text: `探险中：${zone?.name ?? '未知区域'}`,
      starving: exp?.pausedReason === 'starving' || poke.currentSatiety <= 0,
    };
  }

  if (slotId === 'farm:supervisor') {
    return {
      text: '农田园艺主管（统管全部梯田）',
      starving: poke.currentSatiety <= 0,
    };
  }

  if (slotId.startsWith('commission:')) {
    return {
      text: '执行 30 分钟生态委托中',
      starving: poke.currentSatiety <= 0,
    };
  }

  if (slotId.startsWith('assist:')) {
    const cat = slotId.replace('assist:', '') as 'cooking' | 'crafting' | 'construction';
    return {
      text: `驻场协助：${WORK_CATEGORY_LABELS[cat]}`,
      starving: poke.currentSatiety <= 0,
    };
  }

  const slot = activeWorkSlots[slotId];
  const task = slot
    ? (GATHERING_TASKS_REGISTRY[slot.taskId] ??
       PSYCHIC_SCHOOLS_REGISTRY[slot.taskId] ??
       SCAVENGING_SITES_REGISTRY[slot.taskId])
    : undefined;
  if (slot && task) {
    return {
      text: `${WORK_CATEGORY_LABELS[slot.category]}：${task.name}`,
      starving: slot.pausedReason === 'starving' || poke.currentSatiety <= 0,
    };
  }

  return { text: '空闲待命', starving: poke.currentSatiety <= 0 };
}

export function PartyPanel() {
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const inventory = useGameStore((s) => s.inventory);
  const buildings = useGameStore((s) => s.buildings);
  const collectedSpecialIds = useGameStore((s) => s.collectedSpecialIds);
  const psychicSchools = useGameStore((s) => s.psychicSchools);
  const activeWorkSlots = useGameStore((s) => s.activeWorkSlots);
  const activeExpeditions = useGameStore((s) => s.activeExpeditions);

  const feedPokemon = useGameStore((s) => s.feedPokemon);
  const setPokemonAutoEat = useGameStore((s) => s.setPokemonAutoEat);
  const setAllPartyAutoEat = useGameStore((s) => s.setAllPartyAutoEat);
  const equipHeldItem = useGameStore((s) => s.equipHeldItem);
  const evolvePokemon = useGameStore((s) => s.evolvePokemon);
  const unassignPokemon = useGameStore((s) => s.unassignPokemon);
  const moveToWarehouse = useGameStore((s) => s.moveToWarehouse);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const maxParty = getMaxPartyCapacity(buildings);
  const nowMs = Date.now();

  const ownedDishes = Object.entries(inventory)
    .filter(([id, qty]) => qty > 0 && ITEMS_REGISTRY[id]?.category === 'dish')
    .map(([id, qty]) => ({ def: ITEMS_REGISTRY[id]!, qty }));

  const allDishDefs = Object.values(ITEMS_REGISTRY).filter((i) => i.category === 'dish');

  const [bulkFoodId, setBulkFoodId] = useState<string>('berry_stew');
  const [bulkThreshold, setBulkThreshold] = useState<number>(0.3);
  const [bulkAppliedTip, setBulkAppliedTip] = useState(false);

  const ownedHeldItems = Object.entries(inventory)
    .filter(([id, qty]) => qty > 0 && ITEMS_REGISTRY[id]?.category === 'held_item')
    .map(([id, qty]) => ({ def: ITEMS_REGISTRY[id]!, qty }));

  const handleApplyAllAutoEat = () => {
    setAllPartyAutoEat(bulkFoodId || null, bulkThreshold);
    setBulkAppliedTip(true);
    window.setTimeout(() => setBulkAppliedTip(false), 1800);
  };

  const activeTeamAuras = getActivePartyTeamAuras(partyUids, pokemonById);
  const globalSummary = getGlobalBonusSummary({
    partyUids,
    pokemonById,
    collectedSpecialIds,
    psychicSchools,
  });
  const windmillSpeed = getGlobalBuildingSpeedBonusPct(buildings);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100">
            主队伙伴与养成 ({partyUids.length} / {maxParty})
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            主队中的宝可梦可同时委派到不同的野外生产岗位、探险小队或工坊协助槽。每次进化都将额外觉醒 1 个先天特性！
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('warehouse')}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            前往仓库编队
          </button>
          {maxParty < 6 && (
            <button
              type="button"
              onClick={() => setActiveTab('construction')}
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              扩建营帐解锁 6 宠上限
            </button>
          )}
        </div>
      </div>

      {/* 主队活跃全队光环状态栏 */}
      <div className="mb-4 rounded-xl border border-sky-500/25 bg-slate-900/75 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-sky-300">
            ✨ 主队活跃全队光环 ({activeTeamAuras.length})
          </span>
          <span className="text-[11px] text-slate-400">
            仅主队中一阶进化最终形态的光环对全队生效（同名光环取最高不叠加）
          </span>
        </div>
        {activeTeamAuras.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {activeTeamAuras.map(({ aura, sourceSpeciesName }) => (
              <div
                key={aura.id}
                className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5"
              >
                <span className="font-bold text-sky-200">
                  【{aura.name}】({sourceSpeciesName})
                </span>
                <span className="ml-2 text-slate-300">{aura.description}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-1.5 text-[11px] text-slate-500">
            暂无活跃光环。将鲤鱼王→暴鲤龙、乌波→沼王、卡蒂狗→风速狗、大牙狸→大尾狸、利欧路→路卡利欧或青绵鸟→七夕青鸟进化并编入主队即可激活全队增益！
          </div>
        )}
        <div className="mt-2.5 flex flex-wrap gap-2 border-t border-slate-800/80 pt-2 text-[11px] text-slate-300">
          <span className="font-semibold text-purple-300">全局生态增益汇总：</span>
          <span className="rounded bg-slate-950/70 px-2 py-0.5">
            全局速度 +{Number((globalSummary.speedBonusPct + windmillSpeed).toFixed(1))}%
          </span>
          <span className="rounded bg-slate-950/70 px-2 py-0.5">
            双倍掉落 +{Math.round(globalSummary.doubleDropChance * 100)}%
          </span>
          <span className="rounded bg-slate-950/70 px-2 py-0.5">
            探险战力 +{globalSummary.explorationPowerBonusPct}%
          </span>
          <span className="rounded bg-slate-950/70 px-2 py-0.5">
            捕获率 +{globalSummary.catchRateBonusPct}%
          </span>
          <span className="rounded bg-slate-950/70 px-2 py-0.5">
            专精经验 +{globalSummary.masteryExpBonusPct}%
          </span>
        </div>
      </div>

      {/* 统一自动进食控制栏 */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-slate-900/75 px-4 py-3 text-xs">
        <div>
          <div className="text-sm font-bold text-slate-100">
            🍽️ 统一自动进食设置
          </div>
          <div className="mt-0.5 text-slate-400">
            一键为全部主队伙伴统一配置预设口粮与饱食度触发线（仍可在下方单宠卡片中微调）。
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={bulkFoodId}
            onChange={(e) => setBulkFoodId(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="">关闭全部自动进食</option>
            {allDishDefs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.icon} {d.name} (库存:{inventory[d.id] ?? 0})
              </option>
            ))}
          </select>

          <select
            value={String(bulkThreshold)}
            onChange={(e) => setBulkThreshold(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="0.2">低于 20% 自动进食</option>
            <option value="0.3">低于 30% 自动进食</option>
            <option value="0.5">低于 50% 自动进食</option>
            <option value="0.7">低于 70% 自动进食</option>
          </select>

          <button
            type="button"
            onClick={handleApplyAllAutoEat}
            className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-semibold text-white transition hover:bg-emerald-500"
          >
            {bulkAppliedTip ? '✓ 已应用到全队' : '应用到全部主队'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {partyUids.map((uid) => {
          const poke = pokemonById[uid];
          if (!poke) return null;
          const species = SPECIES_REGISTRY[poke.speciesId];
          const reqExp = getRequiredExpForNextLevel(poke.level);
          const expPct = Math.min(100, Math.round((poke.exp / reqExp) * 100));
          const satPct = Math.min(
            100,
            Math.round((poke.currentSatiety / poke.maxSatiety) * 100),
          );

          const evoTargetId = getAvailableEvolutionTarget(poke);
          const evoTargetSpecies = evoTargetId ? SPECIES_REGISTRY[evoTargetId] : null;
          const nextEvoRule = species?.evolutions[0];

          const jobInfo = describeAssignment(poke, activeWorkSlots, activeExpeditions);
          const heldDef = poke.heldItemId ? ITEMS_REGISTRY[poke.heldItemId] : null;
          const validBuffs = poke.activeBuffs.filter((b) => b.expiresAtMs > nowMs);

          return (
            <div
              key={uid}
              className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/75 p-4 shadow-sm"
            >
              {/* 顶部：名称、属性、等级 */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/90 text-2xl">
                    {species?.emoji ?? '🐾'}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs text-slate-500">
                        #{String(species?.dexNumber ?? 0).padStart(3, '0')}
                      </span>
                      <h3 className="text-base font-bold text-slate-100">
                        {species?.name ?? poke.speciesId}
                      </h3>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {species?.types.map((t) => (
                        <span
                          key={t}
                          className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${TYPE_BADGE_CLASSES[t]}`}
                        >
                          {TYPE_LABELS[t]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="inline-block rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-bold text-emerald-300">
                    Lv.{poke.level}
                  </span>
                  {nextEvoRule && !evoTargetSpecies && (
                    <div className="mt-1 text-[11px] text-slate-500">
                      Lv.{nextEvoRule.requiredLevel} 可进化
                    </div>
                  )}
                </div>
              </div>

              {/* 进化觉醒按钮 */}
              {evoTargetSpecies && (
                <button
                  type="button"
                  onClick={() => evolvePokemon(uid)}
                  className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/20 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/30"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  进化为 {evoTargetSpecies.emoji} {evoTargetSpecies.name}（觉醒新先天特性！）
                </button>
              )}

              {/* 当前工作岗位与工作适性 */}
              <div className="mt-3 rounded-lg border border-slate-800/90 bg-slate-950/60 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={
                      jobInfo.starving
                        ? 'font-semibold text-rose-400'
                        : poke.assignedSlotId
                          ? 'font-medium text-emerald-300'
                          : 'text-slate-400'
                    }
                  >
                    {jobInfo.starving ? '⚠️ 饥饿暂停中 · ' : '● '}
                    {jobInfo.text}
                  </span>
                  <div className="flex gap-1.5">
                    {poke.assignedSlotId && (
                      <button
                        type="button"
                        onClick={() => unassignPokemon(uid)}
                        className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-700"
                      >
                        召回空闲
                      </button>
                    )}
                    {partyUids.length > 1 && (
                      <button
                        type="button"
                        onClick={() => moveToWarehouse(uid)}
                        className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                      >
                        存入仓库
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {species?.workCapabilities.map((wc) => (
                    <span
                      key={wc}
                      className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] text-slate-300"
                    >
                      {WORK_CATEGORY_ICONS[wc]} {WORK_CATEGORY_LABELS[wc]}
                    </span>
                  ))}
                </div>
              </div>

              {/* 经验条与饱食度条 */}
              <div className="mt-3 space-y-2.5">
                <div>
                  <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                    <span>成长经验</span>
                    <span>
                      {poke.exp} / {reqExp} ({expPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-sky-400 transition-all"
                      style={{ width: `${expPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                    <span>工作饱食度</span>
                    <span className={satPct <= 25 ? 'font-semibold text-rose-400' : ''}>
                      {Math.round(poke.currentSatiety)} / {poke.maxSatiety} ({satPct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all ${
                        satPct <= 25
                          ? 'bg-rose-500'
                          : satPct <= 55
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${satPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 手动投喂与自动进食槽 */}
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 p-2.5 text-xs">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    自动进食口粮
                  </label>
                  <select
                    value={poke.autoEatFoodId ?? ''}
                    onChange={(e) =>
                      setPokemonAutoEat(
                        uid,
                        e.target.value || null,
                        poke.autoEatThreshold,
                      )
                    }
                    className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="">关闭自动进食</option>
                    {allDishDefs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.icon} {d.name} (库存:{inventory[d.id] ?? 0})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    自动进食触发线
                  </label>
                  <select
                    value={String(poke.autoEatThreshold)}
                    onChange={(e) =>
                      setPokemonAutoEat(
                        uid,
                        poke.autoEatFoodId,
                        Number(e.target.value),
                      )
                    }
                    className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="0.2">低于 20% 进食</option>
                    <option value="0.3">低于 30% 进食</option>
                    <option value="0.5">低于 50% 进食</option>
                    <option value="0.7">低于 70% 进食</option>
                  </select>
                </div>

                {ownedDishes.length > 0 && (
                  <div className="col-span-2 mt-1 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2">
                    <span className="text-[11px] text-slate-400">立即投喂：</span>
                    {ownedDishes.map(({ def, qty }) => (
                      <button
                        key={def.id}
                        type="button"
                        onClick={() => feedPokemon(uid, def.id)}
                        title={def.description}
                        className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:border-emerald-500/50 hover:bg-slate-700"
                      >
                        {def.icon} {def.name} ×{qty}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 先天特性 + 限时料理 Buff */}
              <div className="mt-3 border-t border-slate-800/80 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-300">
                    先天特性 ({poke.innateTraits.length} / 3)
                  </span>
                  {validBuffs.map((b) => (
                    <span
                      key={b.sourceItemId}
                      className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-300"
                    >
                      🍵 特性×{b.innateTraitMultiplier} (
                      {formatDurationChinese(b.expiresAtMs - nowMs)})
                    </span>
                  ))}
                </div>
                <div className="mt-1.5 space-y-1.5">
                  {species?.teamAuraId && TEAM_AURAS_REGISTRY[species.teamAuraId] && (
                    <div className="flex items-center justify-between rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5">
                      <div>
                        <span className="font-semibold text-sky-200">
                          🌟 光环：{TEAM_AURAS_REGISTRY[species.teamAuraId]!.name}
                        </span>
                        <span className="ml-1.5 text-[11px] text-slate-300">
                          {TEAM_AURAS_REGISTRY[species.teamAuraId]!.description}
                        </span>
                      </div>
                      <span className="rounded border border-sky-400/40 bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                        全队光环
                      </span>
                    </div>
                  )}
                  {poke.innateTraits.map((t) => {
                    const tDef = INNATE_TRAITS_REGISTRY[t.traitId];
                    const val = tDef?.effect.valueByTier[t.tier] ?? 0;
                    const secVal = tDef?.effect.secondaryValueByTier?.[t.tier] ?? 0;
                    let formattedVal = `+${val}%`;
                    if (tDef?.effect.modifier === 'double_drop_chance') {
                      formattedVal = `+${Math.round(val * 100)}%`;
                    } else if (tDef?.effect.modifier === 'satiety_cost_reduce') {
                      formattedVal = `-${val}%`;
                    } else if (tDef?.effect.modifier === 'work_speed_and_double_drop') {
                      formattedVal = `速度+${val}% · 双倍+${Math.round(secVal * 100)}%`;
                    } else if (tDef?.effect.modifier === 'work_encounter_capture') {
                      formattedVal = `奇遇 ${(val * 100).toFixed(1)}%`;
                    }

                    return (
                      <div
                        key={t.traitId}
                        className="flex items-center justify-between rounded-lg bg-slate-950/60 px-2.5 py-1.5"
                      >
                        <div>
                          <span className="font-medium text-slate-200">
                            {tDef?.name ?? t.traitId}
                          </span>
                          <span className="ml-1.5 text-[11px] text-slate-400">
                            {tDef?.description} ({formattedVal})
                          </span>
                        </div>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${TIER_BADGE_CLASSES[t.tier]}`}
                        >
                          {TIER_LABELS[t.tier]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 后天特性（携带道具槽） */}
              <div className="mt-3 border-t border-slate-800/80 pt-3 text-xs">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-semibold text-slate-300">
                    后天特性（携带道具）
                  </span>
                  {heldDef && (
                    <button
                      type="button"
                      onClick={() => equipHeldItem(uid, null)}
                      className="text-[11px] text-slate-400 hover:text-rose-300"
                    >
                      卸下道具
                    </button>
                  )}
                </div>

                {heldDef ? (
                  <div className="flex items-center justify-between rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-2">
                    <div>
                      <div className="font-semibold text-emerald-200">
                        {heldDef.icon} {heldDef.name} · {heldDef.heldTrait?.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-300">
                        {heldDef.heldTrait?.description}
                      </div>
                    </div>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${TIER_BADGE_CLASSES[heldDef.tier]}`}
                    >
                      {TIER_LABELS[heldDef.tier]}
                    </span>
                  </div>
                ) : (
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) equipHeldItem(uid, e.target.value);
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-300"
                  >
                    <option value="">
                      {ownedHeldItems.length > 0
                        ? '选择背包中的携带道具装备...'
                        : '暂无携带道具（可在【道具加工】制作凸凸头盔/采集篮等）'}
                    </option>
                    {ownedHeldItems.map(({ def, qty }) => (
                      <option key={def.id} value={def.id}>
                        {def.icon} {def.name} [{TIER_LABELS[def.tier]}] -{' '}
                        {def.heldTrait?.description} (×{qty})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          );
        })}

        {/* 空余主队槽位提示卡 */}
        {Array.from({ length: Math.max(0, maxParty - partyUids.length) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-6 text-center"
          >
            <div className="text-2xl opacity-50">➕</div>
            <div className="mt-2 text-sm font-semibold text-slate-400">
              空闲主队席位 #{partyUids.length + i + 1}
            </div>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              前往【无人区探险】收服野生宝可梦，并在【宝可梦仓库】中择优编入主队并行工作！
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
