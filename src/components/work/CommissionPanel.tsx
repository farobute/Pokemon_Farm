import { RefreshCw } from 'lucide-react';
import { MasteryBadge } from '@/components/common/MasteryBadge';
import { SkillHeader } from '@/components/common/SkillHeader';
import { COMMISSIONS_REGISTRY, ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import {
  calculateCommissionStats,
  canPokemonPerformWork,
  getCommissionBoardSize,
  getGlobalBonusSummary,
  getMasteryEntry,
  getMaxActiveCommissions,
  hasRequiredItems,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import type { CommissionTier } from '@/types';
import { formatDurationChinese } from '@/utils/format';

const COMM_TIER_LABELS: Readonly<Record<CommissionTier, string>> = {
  common: '普通委托',
  rare: '稀有委托',
  urgent: '紧急委托',
};

const COMM_TIER_CLASSES: Readonly<Record<CommissionTier, string>> = {
  common: 'border-slate-700 bg-slate-800 text-slate-300',
  rare: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  urgent: 'border-amber-500/50 bg-amber-500/20 text-amber-300',
};

export function CommissionPanel() {
  const commSkill = useGameStore((s) => s.playerSkills.commission);
  const masteryById = useGameStore((s) => s.masteryById);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const collectedSpecialIds = useGameStore((s) => s.collectedSpecialIds);
  const psychicSchools = useGameStore((s) => s.psychicSchools);
  const buildings = useGameStore((s) => s.buildings);
  const inventory = useGameStore((s) => s.inventory);
  const commissionBoard = useGameStore((s) => s.commissionBoard);
  const activeCommissions = useGameStore((s) => s.activeCommissions);

  const refreshCommissionBoard = useGameStore((s) => s.refreshCommissionBoard);
  const acceptCommission = useGameStore((s) => s.acceptCommission);
  const cancelCommission = useGameStore((s) => s.cancelCommission);
  const activateLegendaryBeacon = useGameStore((s) => s.activateLegendaryBeacon);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const eligibleCouriers = partyUids
    .map((uid) => pokemonById[uid])
    .filter((p): p is NonNullable<typeof p> =>
      Boolean(p && canPokemonPerformWork(p, 'commission')),
    );

  const maxSlots = getMaxActiveCommissions(buildings);
  const boardSize = getCommissionBoardSize(buildings);
  const beaconCount = inventory['legendary_beacon'] ?? 0;
  const nowMs = Date.now();
  const commGlobal = getGlobalBonusSummary(
    { partyUids, pokemonById, collectedSpecialIds, psychicSchools },
    'commission',
  );

  return (
    <div>
      <SkillHeader
        category="commission"
        subtitle="生态委托板定时提供 3~5 个野生宝可梦求助单（单次约 25~35 分钟）。提交所需料理/道具/材料并派遣 1 只飞行系或龙系伙伴升空执行，赚取海量生态点数、珍稀物资与秘境传说信标！"
      />

      {eligibleCouriers.length === 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <span>
            💡 当前主队中没有具备【生态委托】适性的飞行系或龙系伙伴。前往翠绿林缘（波波）或碧波河湾（青绵鸟）收服后即可派遣！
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

      {/* 秘境传说信标快捷激活横幅 */}
      {beaconCount > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/15 p-4 text-xs">
          <div>
            <div className="text-sm font-bold text-amber-200">
              🌟 持有秘境传说信标 ×{beaconCount}
            </div>
            <div className="mt-0.5 text-amber-100/80">
              立即激活可召唤 1 只尚未收录的稀有/传说藏品宝可梦并直接录入特殊藏品馆（全部集齐则转化为 +50 生态点数）！
            </div>
          </div>
          <button
            type="button"
            onClick={activateLegendaryBeacon}
            className="rounded-xl bg-amber-500 px-4 py-2 font-bold text-slate-950 transition hover:bg-amber-400"
          >
            激活传说信标
          </button>
        </div>
      )}

      {/* 正在执行中的长途委托 */}
      <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <h3 className="text-sm font-bold text-slate-100">
            🕊️ 正在执行的飞行委托 ({activeCommissions.length} / {maxSlots})
          </h3>
          {maxSlots < 2 && (
            <button
              type="button"
              onClick={() => setActiveTab('construction')}
              className="text-xs text-emerald-400 hover:underline"
            >
              升级【生态委托通讯站 Lv.2】解锁双线派遣 →
            </button>
          )}
        </div>

        {activeCommissions.length === 0 ? (
          <div className="py-4 text-center text-xs text-slate-500">
            当前暂无正在飞行的委托信使，从下方委托板接取任务并提交所需物资即可出发。
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {activeCommissions.map((comm) => {
              const tpl = COMMISSIONS_REGISTRY[comm.templateId];
              const courier = pokemonById[comm.assignedPokemonUid];
              if (!tpl || !courier) return null;
              const sp = SPECIES_REGISTRY[courier.speciesId];
              const mastery = getMasteryEntry(masteryById, tpl.id);
              const stats = calculateCommissionStats(
                tpl,
                courier,
                nowMs,
                commSkill.level,
                mastery.level,
                buildings,
                commGlobal,
              );
              const pct = Math.min(
                100,
                Math.round((comm.progressMs / stats.effectiveDurationMs) * 100),
              );
              const remMs = Math.max(0, stats.effectiveDurationMs - comm.progressMs);

              return (
                <div
                  key={comm.commissionId}
                  className="rounded-xl border border-sky-500/30 bg-slate-950/70 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{tpl.icon}</span>
                      <div>
                        <span className="font-bold text-slate-100">{tpl.title}</span>
                        <span className="ml-2 text-emerald-300">
                          信使：{sp?.emoji} {sp?.name} Lv.{courier.level}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">
                        剩余 {formatDurationChinese(remMs)} ({pct}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => cancelCommission(comm.commissionId)}
                        className="rounded bg-rose-500/20 px-2 py-0.5 text-[11px] text-rose-300 hover:bg-rose-500/30"
                      >
                        召回取消
                      </button>
                    </div>
                  </div>
                  {comm.pausedReason === 'starving' ? (
                    <div className="mt-2 text-rose-400">
                      ⚠️ {sp?.name} 饱食度归零暂停飞行，请补充口粮！
                    </div>
                  ) : (
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-sky-400 transition-all duration-200"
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

      {/* 委托板待接取求助单 */}
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-200">
          📋 生态委托板 ({commissionBoard.length} / {boardSize})
        </h3>
        <button
          type="button"
          onClick={refreshCommissionBoard}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          刷新委托板
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {commissionBoard.map((offer) => {
          const tpl = COMMISSIONS_REGISTRY[offer.templateId];
          if (!tpl) return null;
          const canAfford = hasRequiredItems(inventory, tpl.requiredItems);
          const slotFull = activeCommissions.length >= maxSlots;

          return (
            <div
              key={offer.offerId}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{tpl.icon}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-100">{tpl.title}</h4>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${COMM_TIER_CLASSES[tpl.tier]}`}
                        >
                          {COMM_TIER_LABELS[tpl.tier]}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        求助方：{tpl.requesterName} · 基础耗时{' '}
                        {formatDurationChinese(tpl.baseDurationMs)} · 消耗饱食{' '}
                        {tpl.satietyCost}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="mt-2 text-xs text-slate-400">{tpl.description}</p>

                {/* 需提交物资 */}
                <div className="mt-3">
                  <div className="mb-1 text-[11px] font-semibold text-slate-400">
                    需提交补给物资：
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tpl.requiredItems.map((req) => {
                      const item = ITEMS_REGISTRY[req.itemId];
                      const have = inventory[req.itemId] ?? 0;
                      const ok = have >= req.quantity;
                      return (
                        <span
                          key={req.itemId}
                          className={`rounded-lg border px-2 py-1 text-xs ${
                            ok
                              ? 'border-slate-700 bg-slate-950 text-slate-200'
                              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                          }`}
                        >
                          {item?.icon} {item?.name}：{have} / {req.quantity}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* 奖励预览 */}
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                    +{tpl.rewardEcologyPoints} 🌿 生态点数
                  </span>
                  <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-300">
                    +{tpl.rewardPokemonExp} 伙伴EXP
                  </span>
                  {tpl.rewardItems.map((r) => {
                    const item = ITEMS_REGISTRY[r.itemId];
                    return (
                      <span
                        key={r.itemId}
                        className="rounded bg-slate-950 px-2 py-0.5 text-slate-300"
                      >
                        {item?.icon} {item?.name} ({Math.round(r.chance * 100)}%)
                      </span>
                    );
                  })}
                </div>

                <MasteryBadge entryId={tpl.id} />
              </div>

              <div className="mt-4 border-t border-slate-800/80 pt-3">
                {slotFull ? (
                  <div className="rounded-lg bg-slate-800 py-2 text-center text-xs text-slate-400">
                    派遣槽位已满 ({activeCommissions.length}/{maxSlots})
                  </div>
                ) : !canAfford ? (
                  <div className="rounded-lg bg-slate-950 py-2 text-center text-xs text-rose-400/90">
                    所需提交物资不足
                  </div>
                ) : eligibleCouriers.length === 0 ? (
                  <div className="rounded-lg bg-slate-950 py-2 text-center text-xs text-amber-400">
                    主队暂无飞行/龙系信使
                  </div>
                ) : (
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) acceptCommission(offer.offerId, e.target.value);
                    }}
                    className="w-full rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-3 py-2 text-xs font-semibold text-emerald-200"
                  >
                    <option value="">🕊️ 提交物资并派遣信使出发...</option>
                    {eligibleCouriers.map((p) => {
                      const sp = SPECIES_REGISTRY[p.speciesId];
                      return (
                        <option key={p.uid} value={p.uid} className="bg-slate-900 text-slate-200">
                          {sp?.emoji} {sp?.name} Lv.{p.level}{' '}
                          {p.assignedSlotId ? '(从当前岗位调派)' : '(空闲)'}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
