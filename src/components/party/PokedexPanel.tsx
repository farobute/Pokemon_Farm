import { ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import { useGameStore } from '@/store/useGameStore';
import {
  TIER_BADGE_CLASSES,
  TIER_LABELS,
  TYPE_BADGE_CLASSES,
  TYPE_LABELS,
  WORK_CATEGORY_ICONS,
  WORK_CATEGORY_LABELS,
} from '@/utils/format';

export function PokedexPanel() {
  const discoveredSpeciesIds = useGameStore((s) => s.discoveredSpeciesIds);
  const totalCapturedCount = useGameStore((s) => s.totalCapturedCount);
  const ecologyPoints = useGameStore((s) => s.ecologyPoints);
  const inventory = useGameStore((s) => s.inventory);
  const redeemEcologyItem = useGameStore((s) => s.redeemEcologyItem);

  const allSpecies = Object.values(SPECIES_REGISTRY).sort(
    (a, b) => a.dexNumber - b.dexNumber,
  );
  const exchangeItems = Object.values(ITEMS_REGISTRY).filter(
    (item) => typeof item.ecologyExchangeCost === 'number',
  );

  return (
    <div className="space-y-6">
      {/* 生态研究中心兑换商店 */}
      <section className="rounded-xl border border-emerald-500/25 bg-slate-900/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-100">🌿 无人区生态研究中心</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              在仓库将多余宝可梦放归自然可获得生态研究点数，用于兑换稀有携带护具、大师球与特训经验甜点。
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-bold text-emerald-300">
            可用生态点数：{ecologyPoints} 🌿
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {exchangeItems.map((item) => {
            const cost = item.ecologyExchangeCost ?? 0;
            const affordable = ecologyPoints >= cost;
            const owned = inventory[item.id] ?? 0;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-100">
                      {item.icon} {item.name}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${TIER_BADGE_CLASSES[item.tier]}`}
                    >
                      {TIER_LABELS[item.tier]}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{item.description}</p>
                  {item.heldTrait && (
                    <div className="mt-1.5 text-xs text-emerald-300">
                      后天特性：{item.heldTrait.description}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs">
                  <span className="text-slate-500">当前持有：{owned}</span>
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => redeemEcologyItem(item.id)}
                    className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                      affordable
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'cursor-not-allowed bg-slate-800 text-slate-500'
                    }`}
                  >
                    兑换 ({cost} 🌿)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 41宠生态图鉴 */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              📖 无人区生态图鉴 ({discoveredSpeciesIds.length} / {allSpecies.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              累计收服野生宝可梦 {totalCapturedCount} 次。未解锁物种会显示栖息地与进化线索。
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {allSpecies.map((sp) => {
            const unlocked = discoveredSpeciesIds.includes(sp.id);
            const evo = sp.evolutions[0];
            const evoTarget = evo ? SPECIES_REGISTRY[evo.targetSpeciesId] : null;

            return (
              <div
                key={sp.id}
                className={`rounded-xl border p-3.5 transition ${
                  unlocked
                    ? 'border-slate-800 bg-slate-950/70'
                    : 'border-slate-800/60 bg-slate-950/30 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{unlocked ? sp.emoji : '❔'}</span>
                    <div>
                      <div className="font-mono text-[11px] text-slate-500">
                        #{String(sp.dexNumber).padStart(3, '0')}
                      </div>
                      <div className="text-sm font-bold text-slate-100">
                        {unlocked ? sp.name : '未发现物种'}
                      </div>
                    </div>
                  </div>
                  {unlocked && (
                    <div className="flex gap-1">
                      {sp.types.map((t) => (
                        <span
                          key={t}
                          className={`rounded border px-1.5 py-0.5 text-[10px] ${TYPE_BADGE_CLASSES[t]}`}
                        >
                          {TYPE_LABELS[t]}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-2.5 text-[11px] text-slate-400">
                  📍 生态线索：{sp.habitatHint}
                </div>

                {unlocked && (
                  <>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {sp.workCapabilities.map((wc) => (
                        <span
                          key={wc}
                          className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300"
                        >
                          {WORK_CATEGORY_ICONS[wc]} {WORK_CATEGORY_LABELS[wc]}
                        </span>
                      ))}
                    </div>
                    {evo && evoTarget && (
                      <div className="mt-2 text-[11px] text-amber-300/90">
                        ✨ Lv.{evo.requiredLevel} 进化为 {evoTarget.name}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
