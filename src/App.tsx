import { useEffect, useState } from 'react';
import { OfflineReportModal, SaveManagerModal } from '@/components/common/Modals';
import { Sidebar, TopActivityBar } from '@/components/layout/Sidebar';
import { InventoryPanel } from '@/components/party/InventoryPanel';
import { PartyPanel } from '@/components/party/PartyPanel';
import { PokedexPanel } from '@/components/party/PokedexPanel';
import { WarehousePanel } from '@/components/party/WarehousePanel';
import { CommissionPanel } from '@/components/work/CommissionPanel';
import { ExplorationPanel } from '@/components/work/ExplorationPanel';
import { FarmingPanel } from '@/components/work/FarmingPanel';
import { GatheringPanel } from '@/components/work/GatheringPanel';
import { PsychicPanel } from '@/components/work/PsychicPanel';
import { ScavengingPanel } from '@/components/work/ScavengingPanel';
import { ConstructionPanel } from '@/components/workshop/ConstructionPanel';
import { WorkshopPanel } from '@/components/workshop/WorkshopPanel';
import { DEFAULT_TICK_INTERVAL_MS } from '@/engine';
import { useGameStore } from '@/store/useGameStore';

export function App() {
  const activeTab = useGameStore((s) => s.activeTab);
  const activityLogs = useGameStore((s) => s.activityLogs);
  const hydrateOnBoot = useGameStore((s) => s.hydrateOnBoot);
  const tick = useGameStore((s) => s.tick);
  const saveNow = useGameStore((s) => s.saveNow);

  const [saveModalOpen, setSaveModalOpen] = useState(false);

  // 启动加载存档与离线补偿结算 + 100ms 主游戏循环 + 定时/卸载自动保存
  useEffect(() => {
    hydrateOnBoot();

    let lastTime = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.max(0, now - lastTime);
      lastTime = now;
      tick(delta, now);
    }, DEFAULT_TICK_INTERVAL_MS);

    const autoSaveTimer = window.setInterval(() => {
      saveNow();
    }, 10_000);

    const handleBeforeUnload = () => {
      saveNow();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(autoSaveTimer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hydrateOnBoot, tick, saveNow]);

  const renderMainPanel = () => {
    switch (activeTab) {
      case 'party':
        return <PartyPanel />;
      case 'warehouse':
        return <WarehousePanel />;
      case 'pokedex':
        return <PokedexPanel />;
      case 'inventory':
        return <InventoryPanel />;
      case 'farming':
        return <FarmingPanel />;
      case 'psychic':
        return <PsychicPanel />;
      case 'scavenging':
        return <ScavengingPanel />;
      case 'commission':
        return <CommissionPanel />;
      case 'foraging':
      case 'woodcutting':
      case 'mining':
      case 'fishing':
        return <GatheringPanel category={activeTab} />;
      case 'exploration':
        return <ExplorationPanel />;
      case 'crafting':
      case 'cooking':
        return <WorkshopPanel category={activeTab} />;
      case 'construction':
        return <ConstructionPanel />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar onOpenSaveModal={() => setSaveModalOpen(true)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopActivityBar />

        <main className="flex-1 overflow-y-auto p-6">{renderMainPanel()}</main>

        {/* 底部实时生态农场日志条 */}
        <footer className="border-t border-slate-800 bg-slate-900/80 px-6 py-2">
          <div className="flex items-center gap-3 overflow-x-auto text-xs whitespace-nowrap">
            <span className="font-semibold text-slate-500">农场动态：</span>
            {activityLogs.slice(0, 3).map((log) => (
              <span
                key={log.id}
                className={`rounded px-2 py-0.5 ${
                  log.kind === 'capture'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : log.kind === 'evolution'
                      ? 'bg-amber-500/20 font-semibold text-amber-200'
                      : 'bg-slate-800/70 text-slate-300'
                }`}
              >
                {log.message}
              </span>
            ))}
          </div>
        </footer>
      </div>

      <OfflineReportModal />
      <SaveManagerModal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
      />
    </div>
  );
}

export default App;
