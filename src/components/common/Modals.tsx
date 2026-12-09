import { Download, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { ITEMS_REGISTRY, SPECIES_REGISTRY } from '@/data';
import { useGameStore } from '@/store/useGameStore';
import { formatDurationChinese, WORK_CATEGORY_LABELS } from '@/utils/format';

export function OfflineReportModal() {
  const report = useGameStore((s) => s.offlineReport);
  const dismiss = useGameStore((s) => s.dismissOfflineReport);

  if (!report) return null;

  const gainedEntries = Object.entries(report.itemsGained);
  const consumedEntries = Object.entries(report.itemsConsumed);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-emerald-500/30 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <h3 className="text-lg font-bold text-slate-100">离线挂机结算报告</h3>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-300">
          欢迎回到无人区农场！你离线了{' '}
          <strong className="text-emerald-300">
            {formatDurationChinese(report.elapsedMs)}
          </strong>
          ，宝可梦伙伴们一直在勤奋工作：
        </p>

        <div className="mt-4 space-y-4 text-xs">
          {report.pokemonCaptured.length > 0 && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
              <div className="font-semibold text-emerald-300">
                🎉 新收服野生宝可梦 ({report.pokemonCaptured.length} 只)
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {report.pokemonCaptured.map((c) => {
                  const sp = SPECIES_REGISTRY[c.speciesId];
                  return (
                    <span
                      key={c.uid}
                      className="rounded-md bg-slate-900/80 px-2 py-1 text-slate-200"
                    >
                      {sp?.emoji} {sp?.name ?? c.speciesId} Lv.{c.level}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {(report.pokemonLevelUps.length > 0 ||
            report.playerSkillLevelUps.length > 0) && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="font-semibold text-amber-300">⬆️ 等级提升</div>
              <div className="mt-1.5 space-y-1 text-slate-300">
                {report.pokemonLevelUps.map((lu) => {
                  const sp = SPECIES_REGISTRY[lu.speciesId];
                  return (
                    <div key={lu.uid}>
                      {sp?.emoji} {sp?.name ?? lu.speciesId}：Lv.{lu.fromLevel} →{' '}
                      <strong className="text-emerald-300">Lv.{lu.toLevel}</strong>
                    </div>
                  );
                })}
                {report.playerSkillLevelUps.map((su) => (
                  <div key={su.category}>
                    农场主【{WORK_CATEGORY_LABELS[su.category]}】：Lv.{su.fromLevel} →{' '}
                    <strong className="text-amber-300">Lv.{su.toLevel}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {gainedEntries.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="font-semibold text-slate-200">📦 净增物资收获</div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {gainedEntries.map(([itemId, qty]) => {
                  const item = ITEMS_REGISTRY[itemId];
                  return (
                    <div
                      key={itemId}
                      className="flex items-center justify-between rounded bg-slate-900 px-2 py-1"
                    >
                      <span>
                        {item?.icon} {item?.name ?? itemId}
                      </span>
                      <span className="font-semibold text-emerald-400">+{qty}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {consumedEntries.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="font-semibold text-slate-400">🍲 净消耗补给/材料</div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {consumedEntries.map(([itemId, qty]) => {
                  const item = ITEMS_REGISTRY[itemId];
                  return (
                    <div
                      key={itemId}
                      className="flex items-center justify-between rounded bg-slate-900 px-2 py-1 text-slate-400"
                    >
                      <span>
                        {item?.icon} {item?.name ?? itemId}
                      </span>
                      <span>-{qty}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {gainedEntries.length === 0 &&
            report.pokemonCaptured.length === 0 &&
            report.pokemonLevelUps.length === 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-slate-400">
                离线期间任务推进了进度，或因饱食度/材料耗尽已自动暂停。
              </div>
            )}
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="mt-5 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
        >
          收下收益，继续经营
        </button>
      </div>
    </div>
  );
}

export function SaveManagerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const exportSave = useGameStore((s) => s.exportSave);
  const importSave = useGameStore((s) => s.importSave);
  const resetNewGame = useGameStore((s) => s.resetNewGame);

  const [jsonBuffer, setJsonBuffer] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const handleExport = () => {
    const data = exportSave();
    setJsonBuffer(data);
    void navigator.clipboard?.writeText(data);
    setFeedback('已生成存档 JSON 并尝试复制到剪贴板！');
  };

  const handleImport = () => {
    if (!jsonBuffer.trim()) {
      setFeedback('请先粘贴有效的存档 JSON 内容。');
      return;
    }
    const ok = importSave(jsonBuffer);
    if (ok) {
      setFeedback('存档导入成功！');
      setTimeout(onClose, 600);
    } else {
      setFeedback('存档格式无效，请检查 JSON 是否完整。');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-bold text-slate-100">本地存档管理（导入 / 导出 / 重置）</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-400">
          游戏会自动保存至浏览器本地存储。你也可以导出 JSON 文本进行备份或跨设备迁移。
        </p>

        <textarea
          value={jsonBuffer}
          onChange={(e) => setJsonBuffer(e.target.value)}
          rows={7}
          placeholder="点击下方【导出当前存档】生成 JSON，或在此粘贴备份 JSON 后点击【导入存档】..."
          className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
        />

        {feedback && (
          <div className="mt-2 rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-emerald-300">
            {feedback}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Download className="h-3.5 w-3.5" />
              导出当前存档
            </button>
            <button
              type="button"
              onClick={handleImport}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <Upload className="h-3.5 w-3.5" />
              导入存档
            </button>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              删档重开
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                resetNewGame();
                setConfirmReset(false);
                onClose();
              }}
              className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500"
            >
              确认清空并重新开始？
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
