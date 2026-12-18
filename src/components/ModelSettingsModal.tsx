import React, { useState } from 'react';
import { Check, Cpu, Download, KeyRound, ShieldCheck, Upload, X } from 'lucide-react';
import { ModelSettings } from '../types/atoms';
import { exportWorkspaceBackup, importWorkspaceBackup } from '../lib/db';

interface Props {
  open: boolean;
  settings: ModelSettings;
  isDark: boolean;
  onClose: () => void;
  onSave: (next: ModelSettings) => void;
  onDataImported: () => void;
}

export const ModelSettingsModal: React.FC<Props> = ({
  open,
  settings,
  isDark,
  onClose,
  onSave,
  onDataImported,
}) => {
  const [draft, setDraft] = useState<ModelSettings>(settings);
  const [toast, setToast] = useState<string>('');

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  const handleExport = async () => {
    const json = await exportWorkspaceBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `atoms-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setToast('已导出全量持久化项目快照');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const count = await importWorkspaceBackup(String(reader.result || ''));
        setToast(`成功导入 ${count} 个项目及历史版本`);
        onDataImported();
      } catch (err) {
        setToast(err instanceof Error ? err.message : '导入失败');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-5 ${
          isDark
            ? 'bg-zinc-900 border-zinc-800 text-zinc-100'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">AI 引擎与数据持久化管理</h3>
              <p className="text-xs opacity-60">开箱即用免配置，亦支持接入任意 OpenAI 兼容接口</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-zinc-500/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, provider: 'auto' })}
              className={`p-3 rounded-xl border text-left transition ${
                draft.provider === 'auto'
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : isDark
                  ? 'border-zinc-800 bg-zinc-950/60'
                  : 'border-zinc-200 bg-zinc-50'
              }`}
            >
              <div className="text-xs font-bold flex items-center justify-between">
                <span>免配置智能引擎</span>
                {draft.provider === 'auto' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <p className="text-[11px] opacity-65 mt-1 leading-relaxed">
                默认调用云端免 Key 模型 (GPT-Fast)，遇频控自动无缝切换本地意图编译引擎
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDraft({ ...draft, provider: 'custom' })}
              className={`p-3 rounded-xl border text-left transition ${
                draft.provider === 'custom'
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : isDark
                  ? 'border-zinc-800 bg-zinc-950/60'
                  : 'border-zinc-200 bg-zinc-50'
              }`}
            >
              <div className="text-xs font-bold flex items-center justify-between">
                <span>自定义 API Key</span>
                {draft.provider === 'custom' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <p className="text-[11px] opacity-65 mt-1 leading-relaxed">
                直连 OpenAI / DeepSeek / SiliconFlow / OpenRouter 等兼容接口，无频控限制
              </p>
            </button>
          </div>

          {draft.provider === 'custom' && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="text-xs font-medium opacity-75 block mb-1">Base URL</label>
                <input
                  value={draft.baseUrl}
                  onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                  placeholder="https://api.openai.com/v1 或 https://api.deepseek.com/v1"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
                  }`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-medium opacity-75 block mb-1">Model 模型名</label>
                  <input
                    value={draft.model}
                    onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                    placeholder="gpt-4o-mini / deepseek-chat"
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${
                      isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium opacity-75 flex items-center gap-1 mb-1">
                    <KeyRound className="w-3 h-3" /> API Key
                  </label>
                  <input
                    type="password"
                    value={draft.apiKey}
                    onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                    placeholder="sk-..."
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${
                      isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          <div
            className={`rounded-xl p-3.5 border space-y-2.5 ${
              isDark ? 'bg-zinc-950/70 border-zinc-800' : 'bg-zinc-50 border-zinc-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                IndexedDB 数据库持久化备份
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="px-2.5 py-1 rounded-lg border border-current/15 text-[11px] font-medium flex items-center gap-1 hover:bg-emerald-500/10"
                >
                  <Download className="w-3 h-3" /> 导出 JSON
                </button>
                <label className="px-2.5 py-1 rounded-lg border border-current/15 text-[11px] font-medium flex items-center gap-1 hover:bg-emerald-500/10 cursor-pointer">
                  <Upload className="w-3 h-3" /> 导入恢复
                  <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                </label>
              </div>
            </div>
            {toast && <p className="text-[11px] text-emerald-400">{toast}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium opacity-70 hover:opacity-100"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
            >
              保存引擎设置
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
