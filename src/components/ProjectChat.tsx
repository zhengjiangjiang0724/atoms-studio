import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Edit3,
  FileSearch,
  Flame,
  GitCommit,
  Layers,
  Pencil,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import {
  AGENT_PERSONAS,
  AgentId,
  AppVersion,
  AtomsProject,
  ChatMessage,
  QueuedRequest,
  ToolKind,
} from '../types/atoms';
import { AgentProgressState } from '../lib/agentEngine';

interface Props {
  project: AtomsProject;
  messages: ChatMessage[];
  versions: AppVersion[];
  progress: AgentProgressState | null;
  queue: QueuedRequest[];
  isDark: boolean;
  externalDraftPrompt?: string;
  onClearExternalDraft?: () => void;
  onSendPrompt: (prompt: string) => void;
  onStopGeneration: () => void;
  onApprovePlan: (msg: ChatMessage) => void;
  onRestoreVersion: (ver: AppVersion) => void;
  onSelectVersion: (ver: AppVersion) => void;
  onFeedback: (msg: ChatMessage, fb: 'up' | 'down') => void;
  onUpdateProjectTools: (next: AtomsProject) => void;
  onQueueUpdate: (next: QueuedRequest[]) => void;
}

function renderToolIcon(tool: ToolKind) {
  switch (tool) {
    case 'read':
      return <FileSearch className="w-3.5 h-3.5 text-sky-400" />;
    case 'research':
      return <Search className="w-3.5 h-3.5 text-cyan-400" />;
    case 'plan':
      return <Layers className="w-3.5 h-3.5 text-amber-400" />;
    case 'arch':
      return <Sparkles className="w-3.5 h-3.5 text-indigo-400" />;
    case 'code':
      return <Code2 className="w-3.5 h-3.5 text-emerald-400" />;
    case 'verify':
      return <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />;
    case 'seo':
      return <Sparkles className="w-3.5 h-3.5 text-rose-400" />;
    case 'fix':
      return <Wrench className="w-3.5 h-3.5 text-orange-400" />;
  }
}

function renderFormattedText(text: string) {
  // Highlight @agent mentions & **bold** segments cleanly
  const parts = text.split(/(@(?:mike|iris|emma|bob|alex|sarah)|\*\*[^*]+\*\*)/gi);
  return parts.map((part, idx) => {
    if (/^@(mike|iris|emma|bob|alex|sarah)$/i.test(part)) {
      const id = part.slice(1).toLowerCase() as AgentId;
      const ag = AGENT_PERSONAS[id];
      return (
        <span
          key={idx}
          className={`inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md text-[11px] font-bold border ${ag.badgeColor}`}
        >
          @{ag.name}
        </span>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const ProjectChat: React.FC<Props> = ({
  project,
  messages,
  versions,
  progress,
  queue,
  isDark,
  externalDraftPrompt,
  onClearExternalDraft,
  onSendPrompt,
  onStopGeneration,
  onApprovePlan,
  onRestoreVersion,
  onSelectVersion,
  onFeedback,
  onUpdateProjectTools,
  onQueueUpdate,
}) => {
  const [input, setInput] = useState('');
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingQueueId, setEditingQueueId] = useState<string | null>(null);
  const [editingQueueText, setEditingQueueText] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (externalDraftPrompt) {
      setInput(externalDraftPrompt);
      onClearExternalDraft?.();
    }
  }, [externalDraftPrompt, onClearExternalDraft]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, progress?.activeAgent]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;
    onSendPrompt(input.trim());
    setInput('');
  };

  const toggleSteps = (msgId: string) => {
    setExpandedSteps((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const handleCopy = (msg: ChatMessage) => {
    navigator.clipboard.writeText(msg.content);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const moveQueueItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= queue.length) return;
    const copy = [...queue];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    onQueueUpdate(copy);
  };

  const saveQueueEdit = (id: string) => {
    if (!editingQueueText.trim()) return;
    onQueueUpdate(
      queue.map((q) => (q.id === id ? { ...q, prompt: editingQueueText.trim() } : q))
    );
    setEditingQueueId(null);
  };

  return (
    <div
      className={`h-full flex flex-col border-r ${
        isDark ? 'bg-zinc-950 border-zinc-800/90' : 'bg-stone-50 border-stone-200'
      }`}
    >
      {/* Messages Timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg) => {
          if (msg.sender === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-2.5 bg-emerald-600 text-white text-xs sm:text-sm leading-relaxed shadow-sm whitespace-pre-wrap">
                  {msg.content}
                </div>
              </div>
            );
          }

          const persona = AGENT_PERSONAS[msg.sender];
          const linkedVersion = msg.versionId
            ? versions.find((v) => v.id === msg.versionId)
            : undefined;
          const isActiveVer = linkedVersion && linkedVersion.id === project.activeVersionId;
          const isExpanded = !!expandedSteps[msg.id];

          return (
            <div key={msg.id} className="space-y-2">
              {/* Agent Identity Header */}
              <div className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-lg bg-gradient-to-br ${persona.avatarBg} text-white font-bold text-xs flex items-center justify-center shadow-xs`}
                >
                  {persona.name[0]}
                </div>
                <span className="font-bold text-xs">{persona.name}</span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${persona.badgeColor}`}
                >
                  {persona.role}
                </span>
                <span className="text-[10px] opacity-40 ml-auto">
                  {new Date(msg.createdAt).toLocaleTimeString('zh-CN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              {/* Message Card */}
              <div
                className={`ml-8 rounded-2xl border p-3.5 space-y-3 ${
                  isDark ? 'bg-zinc-900/80 border-zinc-800/90' : 'bg-white border-stone-200 shadow-2xs'
                }`}
              >
                {/* Expandable Activity Card ("已处理 N 个步骤") */}
                {msg.activitySteps && msg.activitySteps.length > 0 && (
                  <div
                    className={`rounded-xl border overflow-hidden ${
                      isDark ? 'bg-zinc-950/70 border-zinc-800' : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSteps(msg.id)}
                      className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-semibold hover:bg-emerald-500/5 transition"
                    >
                      <span className="flex items-center gap-1.5">
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        <span>已处理 {msg.activitySteps.length} 个步骤</span>
                      </span>
                      <span className="opacity-50 font-mono">
                        {(
                          msg.activitySteps.reduce((s, x) => s + x.durationMs, 0) / 1000
                        ).toFixed(1)}
                        s
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="px-3 pb-2.5 pt-1 space-y-2 border-t border-current/5">
                        {msg.activitySteps.map((step) => (
                          <div key={step.id} className="flex items-start gap-2 text-[11px]">
                            <div className="mt-0.5 shrink-0">{renderToolIcon(step.tool)}</div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold">{step.label}</div>
                              <div className="opacity-60 truncate">{step.detail}</div>
                            </div>
                            <span className="opacity-45 font-mono shrink-0">
                              {step.durationMs}ms
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Agent Message Text */}
                <div className="text-xs leading-relaxed whitespace-pre-wrap">
                  {renderFormattedText(msg.content)}
                </div>

                {/* Plan Mode Interactive Approval Card */}
                {msg.planProposal && (
                  <div
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      isDark
                        ? 'bg-amber-500/10 border-amber-500/30'
                        : 'bg-amber-50 border-amber-200'
                    }`}
                  >
                    <div className="text-xs font-bold text-amber-400">
                      📋 待确认构建方案（Plan Mode）
                    </div>
                    <ul className="space-y-1 text-[11px] opacity-85 list-disc list-inside">
                      {msg.planProposal.modules.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                    <div className="text-[11px] opacity-65">
                      技术路线：{msg.planProposal.techNotes}
                    </div>
                    {!msg.planProposal.approved ? (
                      <button
                        type="button"
                        disabled={!!progress}
                        onClick={() => onApprovePlan(msg)}
                        className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-zinc-950 font-bold text-xs transition"
                      >
                        ✅ 批准此方案，交由 @Alex 立即构建代码
                      </button>
                    ) : (
                      <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> 方案已批准并移交工程师执行
                      </div>
                    )}
                  </div>
                )}

                {/* Named Version Milestone Card */}
                {linkedVersion && (
                  <div
                    onClick={() => onSelectVersion(linkedVersion)}
                    className={`rounded-xl border p-3 cursor-pointer transition flex items-center justify-between gap-2 ${
                      isActiveVer
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : isDark
                        ? 'bg-zinc-950/80 border-zinc-800 hover:border-zinc-700'
                        : 'bg-stone-50 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <GitCommit className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          版本 {linkedVersion.versionNumber}：{linkedVersion.title}
                        </div>
                        <div className="text-[11px] opacity-60 truncate">
                          {linkedVersion.raceCandidates
                            ? '🏁 含方案 A / B 竞速对比'
                            : `SEO ${linkedVersion.seoReport.score}/100 · 点击在预览区查看`}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isActiveVer
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'bg-zinc-500/20 opacity-70'
                      }`}
                    >
                      {isActiveVer ? '当前预览' : '查看'}
                    </span>
                  </div>
                )}

                {/* Message Action Row (Restore, Copy, Helpful/Unhelpful) */}
                <div className="flex items-center gap-2 pt-1 border-t border-current/5 text-[11px] opacity-70">
                  {linkedVersion && !isActiveVer && (
                    <button
                      type="button"
                      onClick={() => onRestoreVersion(linkedVersion)}
                      title="将项目代码还原到此消息对应的版本"
                      className="px-2 py-1 rounded-lg hover:bg-emerald-500/15 hover:text-emerald-400 font-semibold flex items-center gap-1 transition"
                    >
                      <RotateCcw className="w-3 h-3" />
                      还原至 v{linkedVersion.versionNumber}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopy(msg)}
                    className="p-1 rounded-lg hover:bg-zinc-500/15 flex items-center gap-1"
                    title="复制消息内容"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onFeedback(msg, 'up')}
                    title="有帮助"
                    className={`p-1 rounded-lg hover:bg-zinc-500/15 ${
                      msg.feedback === 'up' ? 'text-emerald-400 opacity-100' : ''
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onFeedback(msg, 'down')}
                    title="没帮助"
                    className={`p-1 rounded-lg hover:bg-zinc-500/15 ${
                      msg.feedback === 'down' ? 'text-rose-400 opacity-100' : ''
                    }`}
                  >
                    <ThumbsDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* Active Agent Working Live Indicator */}
        {progress && (
          <div
            className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
              isDark ? 'bg-zinc-900/90 border-emerald-500/30' : 'bg-white border-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-6 h-6 rounded-lg bg-gradient-to-br ${
                  AGENT_PERSONAS[progress.activeAgent].avatarBg
                } text-white font-bold text-xs flex items-center justify-center animate-pulse shrink-0`}
              >
                {AGENT_PERSONAS[progress.activeAgent].name[0]}
              </div>
              <span className="text-xs font-medium truncate">{progress.statusText}</span>
            </div>
            <button
              type="button"
              onClick={onStopGeneration}
              className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-[11px] font-bold flex items-center gap-1 shrink-0"
            >
              <Square className="w-3 h-3 fill-current" /> 停止
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Queued Messages Panel (editable, deletable, reorderable while team is busy!) */}
      {queue.length > 0 && (
        <div
          className={`mx-3 mb-2 rounded-2xl border p-2.5 space-y-2 ${
            isDark ? 'bg-zinc-900 border-amber-500/30' : 'bg-amber-50/70 border-amber-200'
          }`}
        >
          <div className="text-[11px] font-bold text-amber-400 flex items-center justify-between px-1">
            <span>⏳ 排队待执行需求 ({queue.length}) · 当前任务结束后按序自动运行</span>
          </div>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {queue.map((q, idx) => (
              <div
                key={q.id}
                className={`rounded-xl border px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 ${
                  isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-stone-200'
                }`}
              >
                {editingQueueId === q.id ? (
                  <div className="flex-1 flex items-center gap-1.5">
                    <input
                      value={editingQueueText}
                      onChange={(e) => setEditingQueueText(e.target.value)}
                      className="flex-1 bg-transparent border-b border-emerald-500 focus:outline-none text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => saveQueueEdit(q.id)}
                      className="text-[11px] text-emerald-400 font-bold"
                    >
                      保存
                    </button>
                  </div>
                ) : (
                  <span className="truncate flex-1">
                    <strong className="opacity-50 mr-1.5">#{idx + 1}</strong>
                    {q.prompt}
                  </span>
                )}

                <div className="flex items-center gap-1 shrink-0 opacity-70">
                  <button
                    type="button"
                    title="上移优先执行"
                    disabled={idx === 0}
                    onClick={() => moveQueueItem(idx, -1)}
                    className="p-1 hover:text-emerald-400 disabled:opacity-25"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="下移延后执行"
                    disabled={idx === queue.length - 1}
                    onClick={() => moveQueueItem(idx, 1)}
                    className="p-1 hover:text-emerald-400 disabled:opacity-25"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="编辑排队消息"
                    onClick={() => {
                      setEditingQueueId(q.id);
                      setEditingQueueText(q.prompt);
                    }}
                    className="p-1 hover:text-sky-400"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="移出队列"
                    onClick={() => onQueueUpdate(queue.filter((x) => x.id !== q.id))}
                    className="p-1 hover:text-rose-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Project Chat Input Box */}
      <form
        onSubmit={handleSubmit}
        className={`p-3 border-t space-y-2 ${
          isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white border-stone-200'
        }`}
      >
        {/* Quick Mode / Tool Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() =>
              onUpdateProjectTools({
                ...project,
                mode: project.mode === 'build' ? 'plan' : 'build',
              })
            }
            className={`px-2 py-0.5 rounded-lg border font-semibold transition ${
              project.mode === 'plan'
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                : 'border-current/10 opacity-75 hover:opacity-100'
            }`}
          >
            {project.mode === 'build' ? '⚡ Build' : '📋 Plan'}
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateProjectTools({
                ...project,
                tools: { ...project.tools, teamMode: !project.tools.teamMode },
              })
            }
            className={`px-2 py-0.5 rounded-lg border font-semibold flex items-center gap-1 transition ${
              project.tools.teamMode
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-400'
                : 'border-current/10 opacity-50 hover:opacity-100'
            }`}
          >
            <Users className="w-3 h-3" /> Team
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateProjectTools({
                ...project,
                tools: { ...project.tools, raceMode: !project.tools.raceMode },
              })
            }
            className={`px-2 py-0.5 rounded-lg border font-semibold flex items-center gap-1 transition ${
              project.tools.raceMode
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                : 'border-current/10 opacity-50 hover:opacity-100'
            }`}
          >
            <Flame className="w-3 h-3" /> Race
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateProjectTools({
                ...project,
                tools: { ...project.tools, deepResearch: !project.tools.deepResearch },
              })
            }
            className={`px-2 py-0.5 rounded-lg border font-semibold flex items-center gap-1 transition ${
              project.tools.deepResearch
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-400'
                : 'border-current/10 opacity-50 hover:opacity-100'
            }`}
          >
            <Edit3 className="w-3 h-3" /> Research
          </button>
        </div>

        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            rows={2}
            placeholder={
              progress
                ? '团队正忙，现在发送的新需求将自动进入排队队列…'
                : '输入增量修改指令（如：把主题改成蓝色 / 增加夜间公告栏）按 Enter 发送…'
            }
            className={`flex-1 resize-none rounded-xl border px-3 py-2 text-xs leading-relaxed focus:outline-none focus:border-emerald-500 ${
              isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-stone-50 border-stone-200'
            }`}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="w-9 h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-zinc-950 flex items-center justify-center shrink-0 transition"
          >
            <ArrowUp className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </form>
    </div>
  );
};
