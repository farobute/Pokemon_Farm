import {
  getMasteryBonuses,
  getMasteryEntry,
  getRequiredMasteryExpForNextLevel,
  MAX_MASTERY_LEVEL,
} from '@/engine';
import { useGameStore } from '@/store/useGameStore';

export function MasteryBadge({ entryId }: { entryId: string }) {
  const masteryById = useGameStore((s) => s.masteryById);
  const entry = getMasteryEntry(masteryById, entryId);
  const reqExp = getRequiredMasteryExpForNextLevel(entry.level);
  const pct =
    entry.level >= MAX_MASTERY_LEVEL
      ? 100
      : Math.min(100, Math.round((entry.exp / reqExp) * 100));
  const bonuses = getMasteryBonuses(entry.level);

  return (
    <div className="mt-2 rounded-lg border border-slate-800/90 bg-slate-950/60 px-2.5 py-1.5 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-semibold text-amber-300">
          ★ 条目专精 Lv.{entry.level}
          {entry.level >= MAX_MASTERY_LEVEL ? ' (MAX)' : ''}
        </span>
        <span className="text-slate-400">
          速度 +{bonuses.speedBonusPct}% · 双倍 +{(bonuses.doubleDropChance * 100).toFixed(1)}% · 工作EXP +{bonuses.workExpBonusPct}% · 专精EXP +{bonuses.masteryExpGainBonusPct}%
        </span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-amber-400/90 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          {entry.level >= MAX_MASTERY_LEVEL ? 'MAX' : `${entry.exp}/${reqExp}`}
        </span>
      </div>
    </div>
  );
}
