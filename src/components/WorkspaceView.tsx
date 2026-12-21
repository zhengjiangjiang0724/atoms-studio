import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  Bug,
  Check,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  Flame,
  Globe,
  History,
  Laptop,
  Moon,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  Share2,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import {
  AppVersion,
  AtomsProject,
  ChatMessage,
  ModelSettings,
  QueuedRequest,
  RuntimeIssue,
  SelectedDomElement,
} from '../types/atoms';
import {
  listMessages,
  listVersions,
  saveMessage,
  saveProject,
  saveVersion,
} from '../lib/db';
import { AgentProgressState, runMultiAgentWorkflow } from '../lib/agentEngine';
import {
  analyzeSeo,
  autoOptimizeSeoHtml,
  buildInstrumentedPreviewHtml,
} from '../lib/sandboxBridge';
import { ProjectChat } from './ProjectChat';
import { PublishModal } from './PublishModal';
import { gameProjectFiles, isLegacy2048, isReact2048, zipGameProject } from '../lib/game2048Project';
import { isTaskPreview } from '../lib/taskStorage';
import { upgradeTaskRuntime } from '../lib/taskBoard';
import { useTaskStorageBridge } from '../lib/useTaskStorageBridge';

interface Props {
  project: AtomsProject;
  initialPrompt?: string | null;
  fullscreen?: boolean;
  isDark: boolean;
  modelSettings: ModelSettings;
  onToggleTheme: () => void;
  onOpenModelSettings: () => void;
  onBackHome: () => void;
  onProjectUpdated: (proj: AtomsProject) => void;
}

type ViewerTab = 'preview' | 'race' | 'code' | 'versions';
type ViewportSize = 'desktop' | 'tablet' | 'mobile';

export const WorkspaceView: React.FC<Props> = ({
  project,
  initialPrompt,
  fullscreen = false,
  isDark,
  modelSettings,
  onToggleTheme,
  onOpenModelSettings,
  onBackHome,
  onProjectUpdated,
}) => {
  const [curProject, setCurProject] = useState<AtomsProject>(project);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [versions, setVersions] = useState<AppVersion[]>([]);
  const [progress, setProgress] = useState<AgentProgressState | null>(null);
  const [queue, setQueue] = useState<QueuedRequest[]>([]);

  const [tab, setTab] = useState<ViewerTab>('preview');
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [iframeKey, setIframeKey] = useState(0);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(project.name);

  // Visual Editor State
  const [visualEdit, setVisualEdit] = useState(false);
  const [selectedEl, setSelectedEl] = useState<SelectedDomElement | null>(null);
  const [elText, setElText] = useState('');
  const [elColor, setElColor] = useState('#111827');
  const [elBg, setElBg] = useState('#ffffff');
  const [applyBg, setApplyBg] = useState(false);
  const [elAiPrompt, setElAiPrompt] = useState('');
  const [externalChatDraft, setExternalChatDraft] = useState('');

  // Code Editor State
  const [codeDraft, setCodeDraft] = useState('');
  const [codeDirty, setCodeDirty] = useState(false);
  const [selectedSource, setSelectedSource] = useState('src/Game.jsx');

  // Runtime Error Issue Report (bottom-left notification + Resolve + Stack drawer)
  const [runtimeIssue, setRuntimeIssue] = useState<RuntimeIssue | null>(null);
  const [showIssueStack, setShowIssueStack] = useState(false);
  const [resolvingIssue, setResolvingIssue] = useState(false);

  // Share & Publish Modals
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [toast, setToast] = useState('');

  // Race View Layout
  const [raceSplit, setRaceSplit] = useState<'split' | 'A' | 'B'>('split');

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const raceARef = useRef<HTMLIFrameElement | null>(null);
  const raceBRef = useRef<HTMLIFrameElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const initialTriggeredRef = useRef(false);
  const curProjectRef = useRef(curProject);
  const versionsRef = useRef(versions);
  curProjectRef.current = curProject;
  versionsRef.current = versions;

  const activeVersion =
    versions.find((v) => v.id === curProject.activeVersionId) ||
    versions[versions.length - 1] ||
    null;

  const activeCode = activeVersion?.code ?? null;
  const reactGame = isReact2048(activeCode);
  const reactExport = reactGame || isLegacy2048(activeCode) || (!!activeVersion && /\b2048\b/.test(curProject.description));
  const sourceFiles = reactGame && tab === 'code' && activeCode ? gameProjectFiles(activeCode) : null;
  useTaskStorageBridge(iframeRef, isTaskPreview(activeCode) ? curProject.id : null);
  useTaskStorageBridge(raceARef, isTaskPreview(activeVersion?.raceCandidates?.A.code ?? null) ? `${curProject.id}:race:A` : null);
  useTaskStorageBridge(raceBRef, isTaskPreview(activeVersion?.raceCandidates?.B.code ?? null) ? `${curProject.id}:race:B` : null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [msgs, vers] = await Promise.all([
        listMessages(project.id),
        listVersions(project.id),
      ]);
      if (cancelled) return;
      setMessages(msgs);
      setVersions(vers);
      const act =
        vers.find((v) => v.id === project.activeVersionId) || vers[vers.length - 1] || null;
      if (act) {
        setCodeDraft(act.code);
        setCodeDirty(false);
        if (act.raceCandidates && !act.raceCandidates.selected) {
          setTab('race');
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [project.id, project.activeVersionId]);

  useEffect(() => {
    if (activeVersion && !codeDirty) {
      setCodeDraft(activeVersion.code);
    }
  }, [activeVersion, codeDirty]);

  const executeWorkflow = useCallback(
    async (
      promptText: string,
      opts?: { skipPlanPause?: boolean; isErrorResolve?: boolean; recordUserMsg?: boolean }
    ) => {
      const recordUser = opts?.recordUserMsg ?? true;
      if (recordUser) {
        const userMsg: ChatMessage = {
          id: `msg-${Date.now()}-u`,
          projectId: curProjectRef.current.id,
          sender: 'user',
          content: promptText,
          createdAt: Date.now(),
        };
        await saveMessage(userMsg);
        setMessages((prev) => [...prev, userMsg]);
      }

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        await runMultiAgentWorkflow({
          project: curProjectRef.current,
          prompt: promptText,
          existingVersions: versionsRef.current,
          settings: modelSettings,
          skipPlanPause: opts?.skipPlanPause,
          isErrorResolve: opts?.isErrorResolve,
          signal: ctrl.signal,
          onMessageCreated: (m) => {
            setMessages((prev) => [...prev, m]);
          },
          onVersionCreated: (ver, updatedProj) => {
            setVersions((prev) => [...prev, ver]);
            setCurProject(updatedProj);
            onProjectUpdated(updatedProj);
            setCodeDraft(ver.code);
            setCodeDirty(false);
            setSelectedEl(null);
            if (ver.raceCandidates && !ver.raceCandidates.selected) {
              setTab('race');
            } else {
              setTab('preview');
            }
            setIframeKey((k) => k + 1);
          },
          onProgress: (st) => setProgress(st),
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          showToast('已停止当前生成，已完成步骤已保留，可补充信息后继续');
        } else {
          showToast(err instanceof Error ? err.message : '生成过程发生错误');
        }
      } finally {
        abortRef.current = null;
        setProgress(null);
        setResolvingIssue(false);
      }
    },
    [modelSettings, onProjectUpdated]
  );

  // Trigger initial prompt when creating a brand new project from Home
  useEffect(() => {
    if (initialPrompt && !initialTriggeredRef.current) {
      initialTriggeredRef.current = true;
      executeWorkflow(initialPrompt, { recordUserMsg: true });
    }
  }, [initialPrompt, executeWorkflow]);

  // Drain Queued Messages automatically in FIFO order whenever team becomes idle!
  useEffect(() => {
    if (!progress && queue.length > 0 && !abortRef.current) {
      const [nextItem, ...rest] = queue;
      setQueue(rest);
      executeWorkflow(nextItem.prompt, { recordUserMsg: true });
    }
  }, [progress, queue, executeWorkflow]);

  // Listen to iframe postMessage events (Runtime Error Bridge + Visual Edit Selection & Commit)
  useEffect(() => {
    const handler = async (ev: MessageEvent) => {
      if (ev.source !== iframeRef.current?.contentWindow) return;
      const data = ev.data || {};
      if (data.type === 'ATOMS_RUNTIME_ERROR') {
        setRuntimeIssue({
          id: `iss-${Date.now()}`,
          message: data.message,
          stack: data.stack || data.message,
          line: data.line,
          timestamp: Date.now(),
        });
      } else if (data.type === 'ATOMS_ELEMENT_SELECTED' && data.payload) {
        const el = data.payload as SelectedDomElement;
        setSelectedEl(el);
        setElText(el.text);
        setElColor(el.color);
        setElBg(el.backgroundColor);
        setApplyBg(false);
      } else if (data.type === 'ATOMS_VISUAL_COMMITTED_HTML' && typeof data.html === 'string') {
        const nextNum =
          versionsRef.current.reduce((m, v) => Math.max(m, v.versionNumber), 0) + 1;
        const newVer: AppVersion = {
          id: `ver-${Date.now()}`,
          projectId: curProjectRef.current.id,
          versionNumber: nextNum,
          title: `可视化微调页面元素 <${selectedEl?.tagName || 'element'}>`,
          summary: '通过 Visual Edit 直接调整页面元素文案与内联视觉样式。',
          code: data.html,
          engine: 'visual-edit',
          seoReport: analyzeSeo(data.html),
          createdAt: Date.now(),
        };
        const updatedProj: AtomsProject = {
          ...curProjectRef.current,
          activeVersionId: newVer.id,
          updatedAt: Date.now(),
        };
        await saveVersion(newVer);
        await saveProject(updatedProj);
        setVersions((prev) => [...prev, newVer]);
        setCurProject(updatedProj);
        onProjectUpdated(updatedProj);
        setCodeDraft(newVer.code);
        setSelectedEl(null);
        setVisualEdit(false);
        showToast(`已将可视化微调保存为版本 v${nextNum}`);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onProjectUpdated, selectedEl?.tagName]);

  const handleSendPrompt = (text: string) => {
    if (progress) {
      setQueue((prev) => [
        ...prev,
        { id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, prompt: text, createdAt: Date.now() },
      ]);
      showToast('智能体忙碌中，新需求已加入排队队列');
      return;
    }
    executeWorkflow(text, { recordUserMsg: true });
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleApprovePlan = async (msg: ChatMessage) => {
    if (!msg.planProposal) return;
    const updatedMsg: ChatMessage = {
      ...msg,
      planProposal: { ...msg.planProposal, approved: true },
    };
    await saveMessage(updatedMsg);
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? updatedMsg : m)));
    executeWorkflow(msg.planProposal.originalPrompt, {
      skipPlanPause: true,
      recordUserMsg: false,
    });
  };

  const handleRestoreVersion = async (ver: AppVersion) => {
    const nextNum = versions.reduce((m, v) => Math.max(m, v.versionNumber), 0) + 1;
    const restoredVer: AppVersion = {
      id: `ver-${Date.now()}`,
      projectId: curProject.id,
      versionNumber: nextNum,
      title: `还原自版本 v${ver.versionNumber}（${ver.title}）`,
      summary: `将应用代码回滚至历史版本 v${ver.versionNumber} 快照。`,
      code: ver.code,
      engine: ver.engine,
      seoReport: analyzeSeo(ver.code),
      createdAt: Date.now(),
    };
    const updatedProj: AtomsProject = {
      ...curProject,
      activeVersionId: restoredVer.id,
      updatedAt: Date.now(),
    };
    await saveVersion(restoredVer);
    await saveProject(updatedProj);

    const sysMsg: ChatMessage = {
      id: `msg-${Date.now()}-restore`,
      projectId: curProject.id,
      sender: 'mike',
      versionId: restoredVer.id,
      content: `已按你的指示将项目回退至 **版本 ${ver.versionNumber}** 状态，并固化为新里程碑 **v${nextNum}**，右侧预览已同步刷新。`,
      createdAt: Date.now(),
    };
    await saveMessage(sysMsg);

    setVersions((prev) => [...prev, restoredVer]);
    setMessages((prev) => [...prev, sysMsg]);
    setCurProject(updatedProj);
    onProjectUpdated(updatedProj);
    setCodeDraft(restoredVer.code);
    setCodeDirty(false);
    setIframeKey((k) => k + 1);
    showToast(`已成功还原至版本 v${ver.versionNumber}`);
  };

  const handleActivateVersion = async (ver: AppVersion) => {
    const updatedProj: AtomsProject = {
      ...curProject,
      activeVersionId: ver.id,
      updatedAt: Date.now(),
    };
    await saveProject(updatedProj);
    setCurProject(updatedProj);
    onProjectUpdated(updatedProj);
    setCodeDraft(ver.code);
    setCodeDirty(false);
    if (ver.raceCandidates && !ver.raceCandidates.selected) {
      setTab('race');
    } else {
      setTab('preview');
    }
    setIframeKey((k) => k + 1);
  };

  const handleSelectRaceWinner = async (winnerKey: 'A' | 'B') => {
    if (!activeVersion?.raceCandidates) return;
    const chosen = activeVersion.raceCandidates[winnerKey];
    const updatedVer: AppVersion = {
      ...activeVersion,
      code: chosen.code,
      seoReport: analyzeSeo(chosen.code),
      raceCandidates: {
        ...activeVersion.raceCandidates,
        selected: winnerKey,
      },
    };
    await saveVersion(updatedVer);
    setVersions((prev) => prev.map((v) => (v.id === updatedVer.id ? updatedVer : v)));
    setCodeDraft(chosen.code);
    setTab('preview');
    setIframeKey((k) => k + 1);
    showToast(`🏆 已选定「${chosen.label}」作为主分支，可继续对话迭代`);
  };

  const handleSaveManualCode = async () => {
    if (!codeDraft.trim()) return;
    const nextNum = versions.reduce((m, v) => Math.max(m, v.versionNumber), 0) + 1;
    const newVer: AppVersion = {
      id: `ver-${Date.now()}`,
      projectId: curProject.id,
      versionNumber: nextNum,
      title: '源码编辑器手动修改保存',
      summary: '在 Code 视图手改 HTML/CSS/JS 源码并保存为新版本。',
      code: codeDraft,
      engine: 'manual-edit',
      seoReport: analyzeSeo(codeDraft),
      createdAt: Date.now(),
    };
    const updatedProj: AtomsProject = {
      ...curProject,
      activeVersionId: newVer.id,
      updatedAt: Date.now(),
    };
    await saveVersion(newVer);
    await saveProject(updatedProj);
    setVersions((prev) => [...prev, newVer]);
    setCurProject(updatedProj);
    onProjectUpdated(updatedProj);
    setCodeDirty(false);
    setTab('preview');
    setIframeKey((k) => k + 1);
    showToast(`源码已保存为新版本 v${nextNum}`);
  };

  const handleAutoOptimizeSeo = async () => {
    if (!activeVersion) return;
    const optimized = autoOptimizeSeoHtml(
      activeVersion.code,
      curProject.name,
      curProject.description
    );
    const nextNum = versions.reduce((m, v) => Math.max(m, v.versionNumber), 0) + 1;
    const newVer: AppVersion = {
      id: `ver-${Date.now()}`,
      projectId: curProject.id,
      versionNumber: nextNum,
      title: 'Sarah 一键优化 SEO 与 OpenGraph 元数据',
      summary: '自动补齐语义化 Title、Meta Description、响应式 Viewport 与 OG 分享标签。',
      code: optimized,
      engine: 'seo-fix',
      seoReport: analyzeSeo(optimized),
      createdAt: Date.now(),
    };
    const updatedProj: AtomsProject = {
      ...curProject,
      activeVersionId: newVer.id,
      updatedAt: Date.now(),
    };
    await saveVersion(newVer);
    await saveProject(updatedProj);
    setVersions((prev) => [...prev, newVer]);
    setCurProject(updatedProj);
    onProjectUpdated(updatedProj);
    showToast(`SEO 已自动优化至 ${newVer.seoReport.score}/100 分（版本 v${nextNum}）`);
  };

  const handleFeedback = async (msg: ChatMessage, fb: 'up' | 'down') => {
    const nextFb = msg.feedback === fb ? null : fb;
    const updated = { ...msg, feedback: nextFb };
    await saveMessage(updated);
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? updated : m)));
  };

  const handleUpdateProject = async (next: AtomsProject) => {
    await saveProject(next);
    setCurProject(next);
    onProjectUpdated(next);
  };

  const handleRenameSubmit = async () => {
    setEditingName(false);
    if (!nameDraft.trim() || nameDraft.trim() === curProject.name) return;
    await handleUpdateProject({ ...curProject, name: nameDraft.trim() });
    showToast('项目名称已更新并持久化');
  };

  const toggleVisualEdit = () => {
    const next = !visualEdit;
    setVisualEdit(next);
    setSelectedEl(null);
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'ATOMS_SET_VISUAL_MODE', enabled: next },
      '*'
    );
  };

  const applyVisualPatch = (commit: boolean) => {
    if (!selectedEl) return;
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: 'ATOMS_APPLY_VISUAL_PATCH',
        selector: selectedEl.selector,
        text: elText,
        color: elColor,
        backgroundColor: elBg,
        applyBg,
        commit,
      },
      '*'
    );
  };

  const triggerDemoRuntimeError = () => {
    setTab('preview');
    iframeRef.current?.contentWindow?.postMessage({ type: 'ATOMS_TRIGGER_DEMO_ERROR' }, '*');
  };

  // Single-click debounced Resolve (aligns with help.atoms.dev/zh Issue Report Step 1)
  const handleResolveIssue = async () => {
    if (!runtimeIssue || resolvingIssue || progress) return;
    setResolvingIssue(true);
    const fixPrompt = `【自动修复问题报告 Resolve】沙箱预览捕获到运行时 JS 异常：\n错误信息：${runtimeIssue.message}\n堆栈位置：${runtimeIssue.stack.slice(
      0,
      240
    )}\n请定位并安全修复此运行时报错，同时完整保留页面全部交互功能。`;
    setRuntimeIssue(null);
    setShowIssueStack(false);
    await executeWorkflow(fixPrompt, { isErrorResolve: true, recordUserMsg: true });
  };

  const downloadVersion = () => {
    if (!activeVersion) return;
    const blob = reactExport
      ? new Blob([zipGameProject(activeVersion.code)], { type: 'application/zip' })
      : new Blob([upgradeTaskRuntime(activeVersion.code)], { type: 'text/html' });
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `${curProject.publish.slug || 'atoms-app'}-v${activeVersion.versionNumber}.${reactExport ? 'zip' : 'html'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setShareMenuOpen(false);
    showToast(reactExport ? '已导出 React 多文件项目' : '已导出独立 HTML 源码');
  };

  const openPreviewNewTab = () => {
    if (!activeVersion) return;
    const hash = `#/project/${encodeURIComponent(curProject.id)}?view=preview`;
    window.open(hash, '_blank', 'noopener');
  };

  const instrumentedHtml = activeVersion
    ? buildInstrumentedPreviewHtml(upgradeTaskRuntime(activeVersion.code), visualEdit && !reactGame)
    : '';

  if (fullscreen) {
    return activeVersion ? (
      <iframe ref={iframeRef} title={curProject.name} srcDoc={upgradeTaskRuntime(activeVersion.code)}
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
        className="block w-screen h-screen border-0 bg-white" />
    ) : <p className="p-4">正在载入项目预览…</p>;
  }

  return (
    <div
      className={`h-screen flex flex-col overflow-hidden ${
        isDark ? 'bg-zinc-950 text-zinc-100' : 'bg-stone-100 text-zinc-900'
      }`}
    >
      {/* Top IDE Header */}
      <header
        className={`h-13 px-4 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'bg-zinc-950 border-zinc-800/90' : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBackHome}
            className="p-1.5 rounded-xl border border-current/10 hover:bg-zinc-500/10 flex items-center gap-1 text-xs font-medium shrink-0"
            title="返回首页项目列表"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {editingName ? (
            <input
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={handleRenameSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit()}
              className="px-2 py-1 rounded-lg border border-emerald-500 bg-transparent text-sm font-bold focus:outline-none"
            />
          ) : (
            <button
              onClick={() => {
                setNameDraft(curProject.name);
                setEditingName(true);
              }}
              title="点击重命名项目"
              className="font-bold text-sm truncate hover:text-emerald-400 transition"
            >
              {curProject.name}
            </button>
          )}

          {activeVersion && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 font-mono font-semibold shrink-0">
              v{activeVersion.versionNumber}
            </span>
          )}

          {curProject.publish.status === 'live' && (
            <a
              href={`#/site/${curProject.publish.slug}`}
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 hover:underline font-medium shrink-0"
            >
              ● Live
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {/* Right Header Actions: Engine, Theme, Share, Publish */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenModelSettings}
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium ${
              isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-stone-50 border-stone-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {modelSettings.provider === 'custom' && modelSettings.apiKey
                ? modelSettings.model
                : '智能引擎'}
            </span>
          </button>

          <button
            onClick={onToggleTheme}
            className={`p-1.5 rounded-xl border ${
              isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-stone-50 border-stone-200'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Share Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShareMenuOpen(!shareMenuOpen)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                isDark
                  ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                  : 'bg-stone-50 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
            {shareMenuOpen && (
              <div
                className={`absolute right-0 top-10 w-56 rounded-2xl border p-2 shadow-2xl z-40 space-y-1 text-xs ${
                  isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-stone-200'
                }`}
              >
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    setShareMenuOpen(false);
                    showToast('已复制项目工作台链接');
                  }}
                  className="w-full p-2 rounded-xl hover:bg-emerald-500/10 text-left font-medium flex items-center gap-2"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-400" /> 复制工作台链接
                </button>
                <button
                  onClick={downloadVersion}
                  className="w-full p-2 rounded-xl hover:bg-emerald-500/10 text-left font-medium flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" /> 导出当前版本 {reactExport ? '(.zip)' : '(.html)'}
                </button>
              </div>
            )}
          </div>

          {/* Publish Button */}
          <button
            onClick={() => setPublishOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Publish</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace: Left Project Chat + Right App Viewer */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Column: Multi-Agent Chat (4/12 on desktop) */}
        <div className="lg:col-span-4 h-full min-h-0 overflow-hidden">
          <ProjectChat
            project={curProject}
            messages={messages}
            versions={versions}
            progress={progress}
            queue={queue}
            isDark={isDark}
            externalDraftPrompt={externalChatDraft}
            onClearExternalDraft={() => setExternalChatDraft('')}
            onSendPrompt={handleSendPrompt}
            onStopGeneration={handleStop}
            onApprovePlan={handleApprovePlan}
            onRestoreVersion={handleRestoreVersion}
            onSelectVersion={handleActivateVersion}
            onFeedback={handleFeedback}
            onUpdateProjectTools={handleUpdateProject}
            onQueueUpdate={setQueue}
          />
        </div>

        {/* Right Column: App Viewer (8/12 on desktop) */}
        <div className="lg:col-span-8 h-full min-h-0 flex flex-col relative">
          {/* App Viewer Toolbar */}
          <div
            className={`h-11 px-3 border-b flex items-center justify-between gap-2 shrink-0 ${
              isDark ? 'bg-zinc-900/70 border-zinc-800' : 'bg-white border-stone-200'
            }`}
          >
            {/* Tabs: Preview | Race (when available) | Code | Versions */}
            <div className="flex items-center gap-1 text-xs">
              <button
                onClick={() => setTab('preview')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                  tab === 'preview'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>

              {activeVersion?.raceCandidates && (
                <button
                  onClick={() => setTab('race')}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                    tab === 'race'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'opacity-75 hover:opacity-100 text-amber-400'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" /> Race 竞速对比
                </button>
              )}

              <button
                onClick={() => setTab('code')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                  tab === 'code'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" /> Code
              </button>

              <button
                onClick={() => setTab('versions')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                  tab === 'versions'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                <History className="w-3.5 h-3.5" /> Versions ({versions.length})
              </button>
            </div>

            {/* Preview Controls: Viewport, Visual Edit, Test Error Injection, Refresh, New Tab */}
            {tab === 'preview' && activeVersion && (
              <div className="flex items-center gap-1.5">
                {/* Viewport Switcher */}
                <div
                  className={`hidden sm:flex items-center rounded-lg p-0.5 border ${
                    isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-stone-100 border-stone-200'
                  }`}
                >
                  <button
                    onClick={() => setViewport('desktop')}
                    title="桌面视口 (100%)"
                    className={`p-1 rounded-md ${
                      viewport === 'desktop' ? 'bg-emerald-500/20 text-emerald-400' : 'opacity-55'
                    }`}
                  >
                    <Laptop className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setViewport('tablet')}
                    title="平板视口 (768px)"
                    className={`p-1 rounded-md ${
                      viewport === 'tablet' ? 'bg-emerald-500/20 text-emerald-400' : 'opacity-55'
                    }`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setViewport('mobile')}
                    title="手机视口 (390px)"
                    className={`p-1 rounded-md ${
                      viewport === 'mobile' ? 'bg-emerald-500/20 text-emerald-400' : 'opacity-55'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Visual Edit Toggle */}
                <button
                  disabled={reactGame || isTaskPreview(activeCode)}
                  onClick={toggleVisualEdit}
                  title="开启后点击预览页任意元素可直接改文案/颜色或发局部 AI 指令"
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition ${
                    visualEdit
                      ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                      : 'border-current/15 opacity-80 hover:opacity-100'
                  }`}
                >
                  <MousePointerClick className="w-3.5 h-3.5" />
                  <span>Visual Edit</span>
                </button>

                {/* Demo Runtime Error Trigger (to test Issue Report + Resolve) */}
                <button
                  onClick={triggerDemoRuntimeError}
                  title="向沙箱注入一次模拟运行时 JS 异常，测试左下角问题报告与一键 Resolve 修复"
                  className="px-2 py-1 rounded-lg border border-amber-500/30 text-amber-400 hover:bg-amber-500/10 text-[11px] font-semibold flex items-center gap-1"
                >
                  <Bug className="w-3 h-3" />
                  <span className="hidden xl:inline">测试异常恢复</span>
                </button>

                <button
                  onClick={() => setIframeKey((k) => k + 1)}
                  title="刷新预览沙箱"
                  className="p-1.5 rounded-lg hover:bg-zinc-500/15 opacity-75 hover:opacity-100"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={openPreviewNewTab}
                  title="在新标签页独立全屏预览"
                  className="p-1.5 rounded-lg hover:bg-zinc-500/15 opacity-75 hover:opacity-100"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* App Viewer Body */}
          <div className="flex-1 min-h-0 relative overflow-hidden flex items-center justify-center">
            {!activeVersion ? (
              <div className="text-center space-y-3 p-8 max-w-md">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto animate-pulse">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-base">
                  {progress ? progress.statusText : '等待首个构建版本生成'}
                </h3>
                <p className="text-xs opacity-60 leading-relaxed">
                  智能体团队完成代码编写后，可交互的实时网页应用将自动在此处渲染展示。
                </p>
              </div>
            ) : tab === 'preview' ? (
              <div
                className={`h-full w-full flex items-center justify-center p-0 ${
                  viewport !== 'desktop' ? 'py-4 bg-zinc-900/40' : ''
                }`}
              >
                <div
                  className={`h-full bg-white transition-all overflow-hidden ${
                    viewport === 'mobile'
                      ? 'w-[390px] rounded-3xl border-4 border-zinc-700 shadow-2xl'
                      : viewport === 'tablet'
                      ? 'w-[768px] rounded-2xl border-2 border-zinc-700 shadow-2xl'
                      : 'w-full'
                  }`}
                >
                  <iframe
                    key={`${activeVersion.id}-${iframeKey}`}
                    ref={iframeRef}
                    title="Atoms App Sandbox Preview"
                    srcDoc={instrumentedHtml}
                    sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
                    className="w-full h-full border-0"
                  />
                </div>

                {/* Floating Visual Element Inspector Drawer */}
                {visualEdit && selectedEl && (
                  <div
                    className={`absolute top-3 right-3 z-30 w-80 rounded-2xl border p-4 shadow-2xl space-y-3 ${
                      isDark
                        ? 'bg-zinc-900/95 border-emerald-500/40 text-zinc-100'
                        : 'bg-white/95 border-emerald-500 text-zinc-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400">
                        🎯 已选中 &lt;{selectedEl.tagName}&gt; 元素
                      </span>
                      <button
                        onClick={() => setSelectedEl(null)}
                        className="p-1 rounded opacity-60 hover:opacity-100"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <label className="text-[11px] opacity-65 block mb-1">文本内容微调</label>
                        <input
                          value={elText}
                          onChange={(e) => setElText(e.target.value)}
                          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${
                            isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-stone-50 border-stone-200'
                          }`}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] opacity-65 block mb-1">文字颜色</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={elColor}
                              onChange={(e) => setElColor(e.target.value)}
                              className="w-7 h-7 rounded cursor-pointer border-0"
                            />
                            <span className="font-mono text-[11px]">{elColor}</span>
                          </div>
                        </div>
                        <div>
                          <label className="text-[11px] opacity-65 flex items-center gap-1 mb-1">
                            <input
                              type="checkbox"
                              checked={applyBg}
                              onChange={(e) => setApplyBg(e.target.checked)}
                            />
                            修改背景色
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={elBg}
                              onChange={(e) => {
                                setElBg(e.target.value);
                                setApplyBg(true);
                              }}
                              className="w-7 h-7 rounded cursor-pointer border-0"
                            />
                            <span className="font-mono text-[11px]">{elBg}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => applyVisualPatch(false)}
                          className="flex-1 py-1.5 rounded-lg border border-current/15 text-[11px] font-semibold hover:bg-zinc-500/10"
                        >
                          实时预览效果
                        </button>
                        <button
                          type="button"
                          onClick={() => applyVisualPatch(true)}
                          className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[11px] font-bold"
                        >
                          保存为新版本
                        </button>
                      </div>
                    </div>

                    {/* Targeted AI Element Redesign */}
                    <div className="pt-2 border-t border-current/10 space-y-1.5">
                      <label className="text-[11px] font-semibold opacity-75 block">
                        或让 @Alex 针对该元素局部重做
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          value={elAiPrompt}
                          onChange={(e) => setElAiPrompt(e.target.value)}
                          placeholder="如：改成渐变发光胶囊按钮..."
                          className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs ${
                            isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-stone-50 border-stone-200'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!elAiPrompt.trim()) return;
                            const targeted = `针对页面元素 (${selectedEl.selector}, 当前标签 <${selectedEl.tagName}>: "${selectedEl.text.slice(
                              0,
                              40
                            )}") 进行局部升级：${elAiPrompt.trim()}`;
                            setElAiPrompt('');
                            setVisualEdit(false);
                            setSelectedEl(null);
                            handleSendPrompt(targeted);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold"
                        >
                          发送
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : tab === 'race' && activeVersion.raceCandidates ? (
              /* Race Mode Side-by-Side Comparison View */
              <div className="w-full h-full flex flex-col">
                <div
                  className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
                    isDark ? 'bg-zinc-900/90 border-zinc-800' : 'bg-amber-50/70 border-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span className="font-bold">
                      Race Mode 并行竞速对比 · 试用两个实时沙箱并选出更优方案
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['split', 'A', 'B'] as const).map((modeKey) => (
                      <button
                        key={modeKey}
                        onClick={() => setRaceSplit(modeKey)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          raceSplit === modeKey
                            ? 'bg-amber-500 text-zinc-950'
                            : 'border border-current/15 opacity-75'
                        }`}
                      >
                        {modeKey === 'split'
                          ? '双栏并排对比'
                          : modeKey === 'A'
                          ? '仅看方案 A'
                          : '仅看方案 B'}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className={`flex-1 min-h-0 grid ${
                    raceSplit === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                  } divide-x divide-zinc-800`}
                >
                  {(['A', 'B'] as const)
                    .filter((k) => raceSplit === 'split' || raceSplit === k)
                    .map((candKey) => {
                      const cand = activeVersion.raceCandidates![candKey];
                      const isWinner = activeVersion.raceCandidates!.selected === candKey;
                      return (
                        <div key={candKey} className="h-full flex flex-col min-h-0">
                          <div
                            className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 ${
                              isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-stone-200'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate flex items-center gap-1.5">
                                <span>{cand.label}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                                  {cand.styleTag}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleSelectRaceWinner(candKey)}
                              className={`px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition ${
                                isWinner
                                  ? 'bg-emerald-500 text-zinc-950'
                                  : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
                              }`}
                            >
                              <Trophy className="w-3 h-3" />
                              {isWinner ? '已选为主版本' : '选定此方案'}
                            </button>
                          </div>
                          <iframe
                            title={cand.label}
                            ref={candKey === 'A' ? raceARef : raceBRef}
                            srcDoc={upgradeTaskRuntime(cand.code)}
                            sandbox="allow-scripts allow-forms allow-modals"
                            className="flex-1 w-full border-0 bg-white"
                          />
                        </div>
                      );
                    })}
                </div>
              </div>
            ) : tab === 'code' ? (
              /* Code Viewer & Live Editor */
              <div className="w-full h-full flex flex-col">
                <div
                  className={`px-4 py-2 border-b flex items-center justify-between text-xs ${
                    isDark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  {sourceFiles ? (
                    <label>React 源码 <select value={selectedSource} onChange={(e) => setSelectedSource(e.target.value)} className="bg-transparent font-mono">
                      {Object.keys(sourceFiles).map((name) => <option key={name} value={name}>{name}</option>)}
                    </select></label>
                  ) : (
                    <span className="font-mono opacity-65">index.html · {codeDraft.split('\n').length} 行</span>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={downloadVersion}
                      className="px-2.5 py-1 rounded-lg border border-current/15 font-medium flex items-center gap-1 hover:bg-zinc-500/10"
                    >
                      <Download className="w-3.5 h-3.5" /> 下载 {reactExport ? 'React .zip' : '.html'}
                    </button>
                    {!sourceFiles && <button
                      disabled={!codeDirty}
                      onClick={handleSaveManualCode}
                      className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-zinc-950 font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> 保存为新版本并预览
                    </button>}
                  </div>
                </div>
                <textarea
                  aria-label={sourceFiles ? 'React 源码（只读）' : 'HTML 源码'}
                  readOnly={!!sourceFiles}
                  value={sourceFiles ? sourceFiles[selectedSource] : codeDraft}
                  onChange={(e) => {
                    setCodeDraft(e.target.value);
                    setCodeDirty(true);
                  }}
                  spellCheck={false}
                  className={`flex-1 w-full p-4 font-mono text-xs leading-relaxed resize-none focus:outline-none ${
                    isDark ? 'bg-zinc-950 text-emerald-100/90' : 'bg-white text-zinc-800'
                  }`}
                />
              </div>
            ) : (
              /* Versions Timeline & SEO Health Report */
              <div className="w-full h-full overflow-y-auto p-6 space-y-6">
                {/* Sarah's SEO Audit Card */}
                <div
                  className={`rounded-2xl border p-5 space-y-3 ${
                    isDark ? 'bg-zinc-900/70 border-zinc-800' : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                        Sarah · SEO & 语义化结构健康度报告
                      </div>
                      <h3 className="text-base font-extrabold mt-0.5">
                        当前激活版本 v{activeVersion.versionNumber} 得分：
                        <span className="text-emerald-400 ml-1">
                          {activeVersion.seoReport.score}/100
                        </span>
                      </h3>
                    </div>
                    <button
                      onClick={handleAutoOptimizeSeo}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> 一键补齐 SEO Meta 标签
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl border border-current/10">
                      <div className="opacity-55">页面标题 &lt;title&gt;</div>
                      <div className="font-semibold mt-0.5 truncate">
                        {activeVersion.seoReport.title}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl border border-current/10">
                      <div className="opacity-55">检出语义化地标</div>
                      <div className="font-mono font-semibold mt-0.5">
                        {activeVersion.seoReport.semanticTags.join(', ') || '基础容器'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Version History List */}
                <div className="space-y-3">
                  <h3 className="text-sm font-extrabold">版本演进时间轴（支持任意历史版本切换或还原）</h3>
                  {[...versions].reverse().map((ver) => {
                    const isCurrent = ver.id === activeVersion.id;
                    const isLive = ver.id === curProject.publish.publishedVersionId;
                    return (
                      <div
                        key={ver.id}
                        className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                          isCurrent
                            ? 'border-emerald-500/50 bg-emerald-500/10'
                            : isDark
                            ? 'bg-zinc-900/60 border-zinc-800'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-extrabold text-xs px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400">
                              v{ver.versionNumber}
                            </span>
                            <span className="font-bold text-sm">{ver.title}</span>
                            {isCurrent && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-zinc-950 font-bold">
                                当前激活
                              </span>
                            )}
                            {isLive && curProject.publish.status === 'live' && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">
                                🌐 线上已发布版本
                              </span>
                            )}
                            <span className="text-[10px] px-2 py-0.5 rounded-full border border-current/15 opacity-65 font-mono">
                              {ver.engine}
                            </span>
                          </div>
                          <p className="text-xs opacity-65">{ver.summary}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-xs">
                          {!isCurrent && (
                            <>
                              <button
                                onClick={() => handleActivateVersion(ver)}
                                className="px-3 py-1.5 rounded-xl border border-current/15 font-semibold hover:bg-zinc-500/10"
                              >
                                切换查看
                              </button>
                              <button
                                onClick={() => handleRestoreVersion(ver)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> 还原此版
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Stack Trace Drawer for Issue Report (Right side drawer when expanded) */}
          {runtimeIssue && showIssueStack && (
            <div
              className={`absolute inset-y-0 right-0 z-40 w-96 max-w-full border-l p-5 shadow-2xl flex flex-col space-y-3 ${
                isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-stone-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-rose-400 flex items-center gap-1.5">
                  <AlertOctagon className="w-4 h-4" /> 问题报告技术日志详情
                </span>
                <button
                  onClick={() => setShowIssueStack(false)}
                  className="p-1 rounded hover:bg-zinc-500/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs font-semibold">{runtimeIssue.message}</div>
              <pre
                className={`flex-1 overflow-auto p-3 rounded-xl font-mono text-[11px] leading-relaxed ${
                  isDark ? 'bg-zinc-900 text-rose-200' : 'bg-stone-100 text-rose-900'
                }`}
              >
                {runtimeIssue.stack}
              </pre>
              <button
                disabled={resolvingIssue || !!progress}
                onClick={handleResolveIssue}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5" /> Resolve 交由 AI 智能体修复
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-Left Issue Report Notification (strictly aligns with help.atoms.dev/zh) */}
      {runtimeIssue && (
        <div
          className={`fixed bottom-4 left-4 z-50 max-w-md rounded-2xl border p-4 shadow-2xl space-y-2.5 ${
            isDark
              ? 'bg-zinc-900 border-rose-500/40 text-zinc-100'
              : 'bg-white border-rose-300 text-zinc-900'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
              <AlertOctagon className="w-4 h-4 shrink-0" />
              <span>问题报告（预览沙箱捕获到运行时异常）</span>
            </div>
            <button
              onClick={() => setRuntimeIssue(null)}
              className="opacity-50 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs opacity-80 line-clamp-2 font-mono">{runtimeIssue.message}</p>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={() => setShowIssueStack(!showIssueStack)}
              className="px-3 py-1.5 rounded-xl border border-current/15 text-[11px] font-semibold hover:bg-zinc-500/10"
            >
              {showIssueStack ? '收起日志' : '查看错误堆栈'}
            </button>
            <button
              disabled={resolvingIssue || !!progress}
              onClick={handleResolveIssue}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 text-[11px] font-extrabold flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{resolvingIssue ? '正在诊断修复…' : 'Resolve 一键修复'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-zinc-900 text-white border border-emerald-500/40 shadow-2xl text-xs font-medium flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Publish Modal */}
      <PublishModal
        open={publishOpen}
        project={curProject}
        activeVersion={activeVersion}
        versions={versions}
        isDark={isDark}
        onClose={() => setPublishOpen(false)}
        onUpdateProject={handleUpdateProject}
        onCreateSanitizedVersion={async (sanitizedHtml) => {
          const nextNum = versions.reduce((m, v) => Math.max(m, v.versionNumber), 0) + 1;
          const cleanVer: AppVersion = {
            id: `ver-${Date.now()}`,
            projectId: curProject.id,
            versionNumber: nextNum,
            title: '安全扫描自动脱敏版本',
            summary: '发布前自动清理疑似硬编码敏感密钥字符串。',
            code: sanitizedHtml,
            engine: 'manual-edit',
            seoReport: analyzeSeo(sanitizedHtml),
            createdAt: Date.now(),
          };
          const nextProj = {
            ...curProject,
            activeVersionId: cleanVer.id,
            updatedAt: Date.now(),
          };
          await saveVersion(cleanVer);
          await saveProject(nextProj);
          setVersions((prev) => [...prev, cleanVer]);
          setCurProject(nextProj);
          onProjectUpdated(nextProj);
          return cleanVer;
        }}
      />
    </div>
  );
};
