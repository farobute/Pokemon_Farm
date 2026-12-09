import {
  Axe,
  Backpack,
  BookOpen,
  Compass,
  CookingPot,
  Fish,
  Hammer,
  KeyRound,
  Pickaxe,
  Save,
  Settings,
  Sparkles,
  Sprout,
  Trees,
  Users,
  Warehouse,
  Wrench,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { SPECIES_REGISTRY } from '@/data';
import {
  getAvailableEvolutionTarget,
  getMaxPartyCapacity,
  getMaxWarehouseCapacity,
} from '@/engine';
import { useGameStore, type NavTabId } from '@/store/useGameStore';
import type { WorkCategory } from '@/types';
import { WORK_CATEGORY_LABELS } from '@/utils/format';

interface NavEntry {
  id: NavTabId;
  label: string;
  group: '农场队伍' | '野外与生产' | '工坊与基建';
  icon: ComponentType<{ className?: string }>;
  skillCategory?: WorkCategory;
}

const NAV_ITEMS: readonly NavEntry[] = [
  { id: 'party', label: '主队与养成', group: '农场队伍', icon: Users },
  { id: 'warehouse', label: '宝可梦仓库', group: '农场队伍', icon: Warehouse },
  { id: 'pokedex', label: '生态图鉴与兑换', group: '农场队伍', icon: BookOpen },
  { id: 'inventory', label: '物资背包', group: '农场队伍', icon: Backpack },
  {
    id: 'foraging',
    label: '林地采集',
    group: '野外与生产',
    icon: Trees,
    skillCategory: 'foraging',
  },
  {
    id: 'farming',
    label: '农田种植',
    group: '野外与生产',
    icon: Sprout,
    skillCategory: 'farming',
  },
  {
    id: 'woodcutting',
    label: '森林伐木',
    group: '野外与生产',
    icon: Axe,
    skillCategory: 'woodcutting',
  },
  {
    id: 'mining',
    label: '矿脉采掘',
    group: '野外与生产',
    icon: Pickaxe,
    skillCategory: 'mining',
  },
  {
    id: 'fishing',
    label: '水域垂钓',
    group: '野外与生产',
    icon: Fish,
    skillCategory: 'fishing',
  },
  {
    id: 'scavenging',
    label: '拾荒寻宝',
    group: '野外与生产',
    icon: KeyRound,
    skillCategory: 'scavenging',
  },
  {
    id: 'psychic',
    label: '超能力共鸣',
    group: '野外与生产',
    icon: Sparkles,
    skillCategory: 'psychic',
  },
  {
    id: 'commission',
    label: '生态委托',
    group: '野外与生产',
    icon: Compass,
    skillCategory: 'commission',
  },
  {
    id: 'exploration',
    label: '无人区探险',
    group: '野外与生产',
    icon: Compass,
    skillCategory: 'exploration',
  },
  {
    id: 'crafting',
    label: '道具加工',
    group: '工坊与基建',
    icon: Wrench,
    skillCategory: 'crafting',
  },
  {
    id: 'cooking',
    label: '料理烹饪',
    group: '工坊与基建',
    icon: CookingPot,
    skillCategory: 'cooking',
  },
  {
    id: 'construction',
    label: '农场建造',
    group: '工坊与基建',
    icon: Hammer,
    skillCategory: 'construction',
  },
];

export function Sidebar({ onOpenSaveModal }: { onOpenSaveModal: () => void }) {
  const activeTab = useGameStore((s) => s.activeTab);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const buildings = useGameStore((s) => s.buildings);
  const discoveredCount = useGameStore((s) => s.discoveredSpeciesIds.length);
  const playerSkills = useGameStore((s) => s.playerSkills);
  const activeWorkSlots = useGameStore((s) => s.activeWorkSlots);
  const activeExpeditions = useGameStore((s) => s.activeExpeditions);
  const activeCommissions = useGameStore((s) => s.activeCommissions);
  const activeWorkshop = useGameStore((s) => s.activeWorkshop);
  const farmPlots = useGameStore((s) => s.farmPlots);
  const ecologyPoints = useGameStore((s) => s.ecologyPoints);
  const ecologyWarehouseExpansions = useGameStore(
    (s) => s.ecologyWarehouseExpansions,
  );
  const saveNow = useGameStore((s) => s.saveNow);

  const maxParty = getMaxPartyCapacity(buildings);
  const maxWarehouse = getMaxWarehouseCapacity(
    buildings,
    ecologyWarehouseExpansions,
  );
  const totalOwned = Object.keys(pokemonById).length;
  const warehouseCount = Math.max(0, totalOwned - partyUids.length);
  const totalSpecies = Object.keys(SPECIES_REGISTRY).length;

  const hasReadyEvo = partyUids.some((uid) => {
    const p = pokemonById[uid];
    return p ? getAvailableEvolutionTarget(p) !== null : false;
  });

  const isCategoryRunning = (cat?: WorkCategory): boolean => {
    if (!cat) return false;
    if (cat === 'farming') return farmPlots.some((p) => p.cropTaskId !== null);
    if (cat === 'commission') return activeCommissions.length > 0;
    if (cat === 'exploration') return Object.keys(activeExpeditions).length > 0;
    if (cat === 'crafting' || cat === 'cooking' || cat === 'construction') {
      return activeWorkshop?.category === cat;
    }
    return Object.values(activeWorkSlots).some((s) => s.category === cat);
  };

  const groups = ['农场队伍', '野外与生产', '工坊与基建'] as const;

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900/90">
      <div className="border-b border-slate-800 px-4 py-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-emerald-400 uppercase">
            Uncharted Ecology
          </span>
          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            🌿 {ecologyPoints} 点
          </span>
        </div>
        <h1 className="mt-0.5 text-base font-bold text-slate-100">宝可梦生态农场</h1>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
        {groups.map((group) => (
          <div key={group}>
            <div className="mb-1 px-2.5 text-[11px] font-semibold tracking-wide text-slate-500">
              {group}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const running = isCategoryRunning(item.skillCategory);

                let badgeText: string | null = null;
                if (item.id === 'party') {
                  badgeText = `${partyUids.length}/${maxParty}`;
                } else if (item.id === 'warehouse') {
                  badgeText = `${warehouseCount}/${maxWarehouse}`;
                } else if (item.id === 'pokedex') {
                  badgeText = `${discoveredCount}/${totalSpecies}`;
                } else if (item.skillCategory) {
                  badgeText = `Lv.${playerSkills[item.skillCategory].level}`;
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-emerald-500/15 font-semibold text-emerald-300'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                      {item.id === 'party' && hasReadyEvo && (
                        <span
                          title="有伙伴可进化"
                          className="h-2 w-2 rounded-full bg-amber-400"
                        />
                      )}
                      {running && (
                        <span
                          title="正在挂机运行中"
                          className="h-2 w-2 animate-pulse rounded-full bg-emerald-400"
                        />
                      )}
                    </div>
                    {badgeText && (
                      <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[11px] text-slate-400">
                        {badgeText}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-800 p-2.5">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={saveNow}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
          >
            <Save className="h-3.5 w-3.5 text-emerald-400" />
            立即保存
          </button>
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="flex items-center justify-center gap-1 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
            title="存档导入/导出/重置"
          >
            <Settings className="h-3.5 w-3.5" />
            存档
          </button>
        </div>
      </div>
    </aside>
  );
}

export function TopActivityBar() {
  const activeWorkSlots = useGameStore((s) => s.activeWorkSlots);
  const activeExpeditions = useGameStore((s) => s.activeExpeditions);
  const activeCommissions = useGameStore((s) => s.activeCommissions);
  const activeWorkshop = useGameStore((s) => s.activeWorkshop);
  const farmPlots = useGameStore((s) => s.farmPlots);
  const farmSupervisorUid = useGameStore((s) => s.farmSupervisorUid);
  const workshopAssistants = useGameStore((s) => s.workshopAssistants);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const formatPokemonTag = (uid?: string): string => {
    if (!uid) return '未知伙伴';
    const poke = pokemonById[uid];
    if (!poke) return '未知伙伴';
    const sp = SPECIES_REGISTRY[poke.speciesId];
    return `${sp?.emoji ?? '🐾'} ${sp?.name ?? poke.speciesId}`;
  };

  const workList = Object.values(activeWorkSlots);
  const activeFarmCount = farmPlots.filter((p) => p.cropTaskId !== null).length;
  const readyFarmCount = farmPlots.filter((p) => p.readyToHarvest && p.cropTaskId).length;
  const mainExp = activeExpeditions['main'];
  const workshopAssistUid = activeWorkshop
    ? workshopAssistants[activeWorkshop.category]
    : undefined;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/60 px-6 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-slate-400">并行挂机线程：</span>
        {workList.length === 0 &&
          !mainExp &&
          !activeWorkshop &&
          activeFarmCount === 0 &&
          activeCommissions.length === 0 && (
          <span className="text-slate-500">
            当前暂无运行中的任务（可在左侧选择野外生产、无人区探险或工坊开始挂机）
          </span>
        )}
        {activeFarmCount > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab('farming')}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 transition ${
              readyFarmCount > 0
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            <span>
              被动农田 ({activeFarmCount}块
              {readyFarmCount > 0 ? ` · ${readyFarmCount}块待收获` : ''}
              {farmSupervisorUid ? ` · 主管:${formatPokemonTag(farmSupervisorUid)}` : ''})
            </span>
          </button>
        )}
        {workList.map((slot) => (
          <button
            key={slot.slotId}
            type="button"
            onClick={() => setActiveTab(slot.category)}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 transition ${
              slot.pausedReason === 'starving'
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            <span>
              {WORK_CATEGORY_LABELS[slot.category]} ·{' '}
              {formatPokemonTag(slot.assignedPokemonUid)}
              {slot.pausedReason === 'starving' ? ' (饥饿暂停)' : ''}
            </span>
          </button>
        ))}
        {mainExp && (
          <button
            type="button"
            onClick={() => setActiveTab('exploration')}
            className="flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-sky-300 hover:bg-sky-500/20"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-400" />
            <span>
              探险：{mainExp.squadPokemonUids.map(formatPokemonTag).join('、')}
              {mainExp.pausedReason === 'starving' ? ' [饥饿]' : ''}
            </span>
          </button>
        )}
        {activeCommissions.length > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab('commission')}
            className="flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-indigo-300 hover:bg-indigo-500/20"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
            <span>
              生态委托 ({activeCommissions.length}项飞行中)
            </span>
          </button>
        )}
        {activeWorkshop && (
          <button
            type="button"
            onClick={() => setActiveTab(activeWorkshop.category)}
            className="flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-300 hover:bg-amber-500/20"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
            <span>
              工坊：{WORK_CATEGORY_LABELS[activeWorkshop.category]} ·{' '}
              {workshopAssistUid && pokemonById[workshopAssistUid]
                ? `协助：${formatPokemonTag(workshopAssistUid)}`
                : '农场主独立'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
