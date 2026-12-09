import { Sidebar } from '@/components/layout/Sidebar';
import { STARTER_INNATE_TRAITS, STARTER_SPECIES_REGISTRY } from '@/data';
import { useGameStore } from '@/store/useGameStore';

export function App() {
  const activeTab = useGameStore((s) => s.activeTab);
  const partyUids = useGameStore((s) => s.partyUids);
  const pokemonById = useGameStore((s) => s.pokemonById);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar />

      <main className="flex-1 overflow-y-auto p-6">
        <header className="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-100">
              无人区农场控制台 · <span className="text-emerald-400">{activeTab}</span>
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              工程基础骨架已就绪。派遣队伍宝可梦协同完成种植、采集、伐木、采矿、钓鱼与探险，逐步建设超级生态农场。
            </p>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {partyUids.map((uid) => {
            const instance = pokemonById[uid];
            if (!instance) return null;
            const species = STARTER_SPECIES_REGISTRY[instance.speciesId];
            return (
              <div
                key={uid}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400">
                      #{String(species?.dexNumber ?? 0).padStart(3, '0')}
                    </span>
                    <h3 className="text-base font-bold text-emerald-300">
                      {species?.name ?? instance.speciesId}
                    </h3>
                  </div>
                  <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200">
                    Lv.{instance.level}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs text-slate-400">
                    <span>饱食度</span>
                    <span>
                      {instance.currentSatiety} / {instance.maxSatiety}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-emerald-500"
                      style={{
                        width: `${Math.round(
                          (instance.currentSatiety / instance.maxSatiety) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-800/80 pt-3 text-xs text-slate-300">
                  <div className="font-medium text-slate-400">先天特性</div>
                  {instance.innateTraits.map((t) => {
                    const traitDef = STARTER_INNATE_TRAITS[t.traitId];
                    return (
                      <div key={t.traitId} className="mt-1 flex items-center justify-between">
                        <span>{traitDef?.name ?? t.traitId}</span>
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] text-emerald-300">
                          {t.tier}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}

export default App;
