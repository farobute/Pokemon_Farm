import { useState } from 'react';
import { ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import { useGameStore } from '@/store/useGameStore';
import type { ItemCategory } from '@/types';
import { TIER_BADGE_CLASSES, TIER_LABELS } from '@/utils/format';

const CATEGORY_TABS: readonly { id: ItemCategory | 'all'; label: string }[] = [
  { id: 'all', label: '全部物资' },
  { id: 'material', label: '生产原材料' },
  { id: 'pokeball', label: '精灵球' },
  { id: 'held_item', label: '携带道具（后天特性）' },
  { id: 'dish', label: '农场料理' },
];

export function InventoryPanel() {
  const inventory = useGameStore((s) => s.inventory);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);
  const feedPokemon = useGameStore((s) => s.feedPokemon);
  const activateLegendaryBeacon = useGameStore((s) => s.activateLegendaryBeacon);

  const [filter, setFilter] = useState<ItemCategory | 'all'>('all');

  const ownedEntries = Object.entries(inventory)
    .filter(([id, qty]) => qty > 0 && Boolean(ITEMS_REGISTRY[id]))
    .map(([id, qty]) => ({ def: ITEMS_REGISTRY[id]!, qty }))
    .filter(({ def }) => (filter === 'all' ? true : def.category === filter));

  return (
    <div>
      <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
        <h2 className="text-lg font-bold text-slate-100">农场物资背包</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          汇总所有采集、种植、伐木、采矿、垂钓与探险产出的素材，以及工坊制作的精灵球、携带道具和料理。
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs transition ${
                filter === tab.id
                  ? 'border border-emerald-500/40 bg-emerald-500/20 font-semibold text-emerald-300'
                  : 'border border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {ownedEntries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-10 text-center text-sm text-slate-500">
          该分类下暂无库存物资。
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {ownedEntries.map(({ def, qty }) => (
            <div
              key={def.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/75 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{def.icon}</span>
                    <div>
                      <div className="text-sm font-bold text-slate-100">{def.name}</div>
                      <span
                        className={`mt-0.5 inline-block rounded border px-1.5 py-0.2 text-[10px] font-semibold ${TIER_BADGE_CLASSES[def.tier]}`}
                      >
                        {TIER_LABELS[def.tier]}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
                    ×{qty.toLocaleString()}
                  </span>
                </div>

                <p className="mt-2.5 text-xs text-slate-400">{def.description}</p>
              </div>

              {def.id === 'legendary_beacon' && (
                <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                  <button
                    type="button"
                    onClick={activateLegendaryBeacon}
                    className="w-full rounded-lg bg-amber-500 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    🌟 激活秘境传说信标
                  </button>
                </div>
              )}

              {def.category === 'dish' && partyUids.length > 0 && (
                <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) feedPokemon(e.target.value, def.id);
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="">投喂给主队宝可梦...</option>
                    {partyUids.map((uid) => {
                      const p = pokemonById[uid];
                      if (!p) return null;
                      const sp = SPECIES_REGISTRY[p.speciesId];
                      return (
                        <option key={uid} value={uid}>
                          {sp?.emoji} {sp?.name} Lv.{p.level} (饱食:{Math.round(p.currentSatiety)}/{p.maxSatiety})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
