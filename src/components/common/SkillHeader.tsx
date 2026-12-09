import { getGlobalBuildingSpeedBonusPct, getRequiredExpForNextLevel } from '@/engine';
import { useGameStore } from '@/store/useGameStore';
import type { WorkCategory } from '@/types';
import { WORK_CATEGORY_ICONS, WORK_CATEGORY_LABELS } from '@/utils/format';

interface SkillHeaderProps {
  category: WorkCategory;
  subtitle: string;
}

export function SkillHeader({ category, subtitle }: SkillHeaderProps) {
  const skill = useGameStore((s) => s.playerSkills[category]);
  const buildings = useGameStore((s) => s.buildings);

  const reqExp = getRequiredExpForNextLevel(skill.level);
  const pct = Math.min(100, Math.round((skill.exp / reqExp) * 100));
  const skillSpeedBonus = Number(((skill.level - 1) * 1.5).toFixed(1));
  const globalBuildingSpeed = getGlobalBuildingSpeedBonusPct(buildings);

  return (
    <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/90 text-2xl">
            {WORK_CATEGORY_ICONS[category]}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-slate-100">
                {WORK_CATEGORY_LABELS[category]}
              </h2>
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                农场主专精 Lv.{skill.level}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-slate-300">
            专精加速：<strong className="text-emerald-400">+{skillSpeedBonus}%</strong>
          </span>
          {globalBuildingSpeed > 0 && (
            <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-slate-300">
              风车全局加速：<strong className="text-amber-300">+{globalBuildingSpeed}%</strong>
            </span>
          )}
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex justify-between text-xs text-slate-400">
          <span>专精经验</span>
          <span>
            {skill.exp.toLocaleString()} / {reqExp.toLocaleString()} EXP ({pct}%)
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-emerald-500 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
