import {
  Axe,
  Backpack,
  Compass,
  CookingPot,
  Fish,
  Hammer,
  Pickaxe,
  Sprout,
  Trees,
  Users,
  Warehouse,
  Wrench,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useGameStore, type GameStore } from '@/store/useGameStore';

interface NavEntry {
  id: GameStore['activeTab'];
  label: string;
  group: '农场队伍' | '野外与生产' | '工坊与基建';
  icon: ComponentType<{ className?: string }>;
}

const NAV_ITEMS: readonly NavEntry[] = [
  { id: 'party', label: '主队与状态 (1/6)', group: '农场队伍', icon: Users },
  { id: 'warehouse', label: '宝可梦仓库', group: '农场队伍', icon: Warehouse },
  { id: 'inventory', label: '物资背包', group: '农场队伍', icon: Backpack },
  { id: 'foraging', label: '林地采集', group: '野外与生产', icon: Trees },
  { id: 'farming', label: '农田种植', group: '野外与生产', icon: Sprout },
  { id: 'woodcutting', label: '森林伐木', group: '野外与生产', icon: Axe },
  { id: 'mining', label: '矿脉采掘', group: '野外与生产', icon: Pickaxe },
  { id: 'fishing', label: '水域垂钓', group: '野外与生产', icon: Fish },
  { id: 'exploration', label: '无人区探险', group: '野外与生产', icon: Compass },
  { id: 'crafting', label: '道具加工', group: '工坊与基建', icon: Wrench },
  { id: 'cooking', label: '料理烹饪', group: '工坊与基建', icon: CookingPot },
  { id: 'construction', label: '农场建造', group: '工坊与基建', icon: Hammer },
];

export function Sidebar() {
  const activeTab = useGameStore((s) => s.activeTab);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const partyCount = useGameStore((s) => s.partyUids.length);

  const groups = ['农场队伍', '野外与生产', '工坊与基建'] as const;

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900/80">
      <div className="border-b border-slate-800 px-5 py-4">
        <div className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
          Uncharted Ecology
        </div>
        <h1 className="mt-0.5 text-lg font-bold text-slate-100">宝可梦生态农场</h1>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group}>
            <div className="mb-1.5 px-2.5 text-xs font-medium text-slate-500">
              {group}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const label =
                  item.id === 'party' ? `主队与状态 (${partyCount}/6)` : item.label;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                      isActive
                        ? 'bg-emerald-500/15 font-medium text-emerald-300'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
