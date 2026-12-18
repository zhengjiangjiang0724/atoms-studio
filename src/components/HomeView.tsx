import React, { useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  Cpu,
  ExternalLink,
  Flame,
  FolderKanban,
  Layers,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AGENT_PERSONAS,
  AgentId,
  AtomsProject,
  BuildMode,
  CreationToolsConfig,
  ModelSettings,
  STARTER_TEMPLATES,
  StarterTemplate,
} from '../types/atoms';

interface Props {
  projects: AtomsProject[];
  isDark: boolean;
  modelSettings: ModelSettings;
  onToggleTheme: () => void;
  onOpenModelSettings: () => void;
  onCreateProject: (params: {
    prompt: string;
    mode: BuildMode;
    tools: CreationToolsConfig;
  }) => void;
  onOpenProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}

const AGENT_ORDER: AgentId[] = ['mike', 'iris', 'emma', 'bob', 'alex', 'sarah'];

export const HomeView: React.FC<Props> = ({
  projects,
  isDark,
  modelSettings,
  onToggleTheme,
  onOpenModelSettings,
  onCreateProject,
  onOpenProject,
  onDeleteProject,
}) => {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<BuildMode>('build');
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [tools, setTools] = useState<CreationToolsConfig>({
    teamMode: true,
    raceMode: false,
    deepResearch: false,
  });

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;
    onCreateProject({ prompt: prompt.trim(), mode, tools });
  };

  const applyTemplate = (tpl: StarterTemplate) => {
    setPrompt(tpl.prompt);
    if (tpl.recommendedTools) {
      setTools((prev) => ({ ...prev, ...tpl.recommendedTools }));
    }
    if (tpl.recommendedMode) {
      setMode(tpl.recommendedMode);
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors ${
        isDark ? 'bg-zinc-950 text-zinc-100' : 'bg-stone-50 text-zinc-900'
      }`}
    >
      {/* Top Navbar */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md border-b ${
          isDark ? 'bg-zinc-950/80 border-zinc-900' : 'bg-stone-50/85 border-stone-200'
        }`}
      >
        <div className="max-w-6xl mx-auto px-5 h-15 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 font-black flex items-center justify-center text-base shadow-lg shadow-emerald-500/20">
              A
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight">Atoms Studio</span>
              <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 font-semibold">
                Multi-Agent App Builder
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="#projects-gallery"
              className="text-xs font-medium px-3 py-1.5 rounded-xl opacity-75 hover:opacity-100 flex items-center gap-1.5"
            >
              <FolderKanban className="w-3.5 h-3.5" />
              Projects ({projects.length})
            </a>
            <button
              onClick={onOpenModelSettings}
              className={`text-xs font-medium px-3 py-1.5 rounded-xl border flex items-center gap-1.5 transition ${
                isDark
                  ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                  : 'bg-white border-stone-200 hover:border-stone-300'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {modelSettings.provider === 'custom' && modelSettings.apiKey
                  ? `自定义: ${modelSettings.model}`
                  : 'AI 引擎: 免配置就绪'}
              </span>
            </button>
            <button
              onClick={onToggleTheme}
              title="切换深色/浅色工作台主题"
              className={`p-2 rounded-xl border transition ${
                isDark
                  ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                  : 'bg-white border-stone-200 hover:border-stone-300'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 pt-14 pb-24 space-y-16">
        {/* Hero + Central Home Composer */}
        <section className="space-y-7 text-center">
          <div className="space-y-3 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>一个提示词，完整 AI 专家团队为你调研、架构、编码并发布上线</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              把想法交给你的智能体团队，
              <br className="hidden sm:inline" />
              即刻生成可交互的真实应用
            </h1>
            <p className="text-sm opacity-65">
              无需注册登录 · 支持多智能体接力、Plan 规划审批、Race 双方案竞速、元素点选微调与一键公开站点发布
            </p>
          </div>

          {/* Atoms Home Composer Box */}
          <form
            onSubmit={handleSubmit}
            className={`max-w-3xl mx-auto rounded-3xl border p-4 text-left shadow-2xl transition ${
              isDark
                ? 'bg-zinc-900/90 border-zinc-800 focus-within:border-emerald-500/50 shadow-black/40'
                : 'bg-white border-stone-200 focus-within:border-emerald-500 shadow-stone-200/70'
            }`}
          >
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleSubmit();
                }
              }}
              rows={3}
              placeholder="用日常语言描述你想打造的网站、数据看板、效率工具或网页游戏（按 Ctrl/Cmd + Enter 立即启动）…"
              className="w-full resize-none bg-transparent text-sm sm:text-base focus:outline-none px-1.5 py-1 leading-relaxed"
            />

            {/* Active Tool Pills */}
            <div className="flex flex-wrap items-center gap-1.5 px-1.5 pb-2.5 pt-1">
              {tools.teamMode && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/25 font-medium">
                  👥 Team Mode 专家协作
                </span>
              )}
              {tools.raceMode && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/25 font-medium">
                  🏁 Race Mode 双方案竞速
                </span>
              )}
              {tools.deepResearch && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/25 font-medium">
                  🔎 Deep Research 深度调研
                </span>
              )}
            </div>

            {/* Composer Toolbar: More (+), Build/Plan dropdown, Send Arrow */}
            <div className="flex items-center justify-between pt-2 border-t border-current/10 relative">
              <div className="flex items-center gap-2">
                {/* More (+) Creation Tools Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(!moreMenuOpen);
                      setModeMenuOpen(false);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                      isDark
                        ? 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                        : 'bg-stone-100 border-stone-200 hover:bg-stone-200/70'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>创作工具 More</span>
                  </button>

                  {moreMenuOpen && (
                    <div
                      className={`absolute left-0 bottom-11 w-72 rounded-2xl border p-2.5 shadow-2xl z-40 space-y-1 ${
                        isDark
                          ? 'bg-zinc-900 border-zinc-800 text-zinc-100'
                          : 'bg-white border-stone-200 text-zinc-900'
                      }`}
                    >
                      <div className="text-[11px] font-semibold opacity-50 px-2 py-1">
                        Atoms Creation Tools
                      </div>
                      <button
                        type="button"
                        onClick={() => setTools({ ...tools, teamMode: !tools.teamMode })}
                        className="w-full p-2 rounded-xl hover:bg-emerald-500/10 flex items-center justify-between text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <Users className="w-4 h-4 text-sky-400" />
                          <div>
                            <div className="text-xs font-bold">Team Mode</div>
                            <div className="text-[10px] opacity-60">多领域智能体可见交接协作</div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            tools.teamMode ? 'bg-emerald-500/20 text-emerald-400' : 'opacity-40'
                          }`}
                        >
                          {tools.teamMode ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTools({ ...tools, raceMode: !tools.raceMode })}
                        className="w-full p-2 rounded-xl hover:bg-emerald-500/10 flex items-center justify-between text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <Flame className="w-4 h-4 text-amber-400" />
                          <div>
                            <div className="text-xs font-bold">Race Mode 竞速模式</div>
                            <div className="text-[10px] opacity-60">并行构建 A/B 两套方案对比选优</div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            tools.raceMode ? 'bg-amber-500/20 text-amber-400' : 'opacity-40'
                          }`}
                        >
                          {tools.raceMode ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTools({ ...tools, deepResearch: !tools.deepResearch })}
                        className="w-full p-2 rounded-xl hover:bg-emerald-500/10 flex items-center justify-between text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <Search className="w-4 h-4 text-cyan-400" />
                          <div>
                            <div className="text-xs font-bold">Deep Research</div>
                            <div className="text-[10px] opacity-60">先由 Iris 调研需求痛点再构建</div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            tools.deepResearch ? 'bg-cyan-500/20 text-cyan-400' : 'opacity-40'
                          }`}
                        >
                          {tools.deepResearch ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Build / Plan Mode Selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setModeMenuOpen(!modeMenuOpen);
                      setMoreMenuOpen(false);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                      mode === 'plan'
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                        : isDark
                        ? 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                        : 'bg-stone-100 border-stone-200 hover:bg-stone-200/70'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{mode === 'build' ? 'Build 直接构建' : 'Plan 先规划后构建'}</span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                  </button>

                  {modeMenuOpen && (
                    <div
                      className={`absolute left-0 bottom-11 w-64 rounded-2xl border p-2 shadow-2xl z-40 space-y-1 ${
                        isDark
                          ? 'bg-zinc-900 border-zinc-800 text-zinc-100'
                          : 'bg-white border-stone-200 text-zinc-900'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setMode('build');
                          setModeMenuOpen(false);
                        }}
                        className={`w-full p-2.5 rounded-xl text-left ${
                          mode === 'build' ? 'bg-emerald-500/15 text-emerald-400' : 'hover:bg-zinc-500/10'
                        }`}
                      >
                        <div className="text-xs font-bold">Build（端到端直接构建）</div>
                        <div className="text-[11px] opacity-65">团队一次性完成规划、编码与实时预览</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('plan');
                          setModeMenuOpen(false);
                        }}
                        className={`w-full p-2.5 rounded-xl text-left ${
                          mode === 'plan' ? 'bg-amber-500/15 text-amber-400' : 'hover:bg-zinc-500/10'
                        }`}
                      >
                        <div className="text-xs font-bold">Plan（先审阅方案再构建）</div>
                        <div className="text-[11px] opacity-65">Emma 先输出功能方案卡，你批准后再写代码</div>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={!prompt.trim()}
                title="发送需求启动智能体团队"
                className="w-9 h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-zinc-950 flex items-center justify-center transition shadow-lg shadow-emerald-500/20"
              >
                <ArrowUp className="w-4.5 h-4.5 stroke-[2.5]" />
              </button>
            </div>
          </form>

          {/* Starting Point Templates */}
          <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left pt-2">
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className={`p-4 rounded-2xl border text-left transition group ${
                  isDark
                    ? 'bg-zinc-900/60 border-zinc-800/90 hover:border-emerald-500/40 hover:bg-zinc-900'
                    : 'bg-white border-stone-200 hover:border-emerald-500/50 shadow-xs'
                }`}
              >
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400">
                  {tpl.badge}
                </span>
                <div className="font-bold text-xs mt-2 group-hover:text-emerald-400 transition">
                  {tpl.title}
                </div>
                <p className="text-[11px] opacity-60 mt-1 line-clamp-2 leading-relaxed">
                  {tpl.subtitle}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Specialist AI Team Strip */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider opacity-70">
                你的虚拟软件工程团队 · 6 位专家角色协同
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {AGENT_ORDER.map((id) => {
              const ag = AGENT_PERSONAS[id];
              return (
                <div
                  key={id}
                  className={`p-3.5 rounded-2xl border space-y-2 ${
                    isDark ? 'bg-zinc-900/50 border-zinc-800/80' : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-lg bg-gradient-to-br ${ag.avatarBg} text-white font-bold text-xs flex items-center justify-center`}
                    >
                      {ag.name[0]}
                    </div>
                    <div>
                      <div className="text-xs font-bold">{ag.name}</div>
                      <div className="text-[10px] opacity-60">{ag.role}</div>
                    </div>
                  </div>
                  <p className="text-[11px] opacity-65 leading-relaxed">{ag.tagline}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Persistent Projects Gallery */}
        <section id="projects-gallery" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold">Projects 已持久化的项目工作区</h2>
              <p className="text-xs opacity-60">
                所有项目、多智能体聊天步骤、历史版本快照与发布站点均持久保存在本地 IndexedDB 数据库中
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((proj) => (
              <div
                key={proj.id}
                onClick={() => onOpenProject(proj.id)}
                className={`p-5 rounded-2xl border cursor-pointer transition flex flex-col justify-between gap-4 group ${
                  isDark
                    ? 'bg-zinc-900/70 border-zinc-800 hover:border-emerald-500/50'
                    : 'bg-white border-stone-200 hover:border-emerald-500 shadow-xs'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          proj.publish.status === 'live'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : proj.publish.status === 'paused'
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                            : 'bg-zinc-500/15 text-zinc-400'
                        }`}
                      >
                        {proj.publish.status === 'live'
                          ? '● Live 已上线'
                          : proj.publish.status === 'paused'
                          ? '⏸ Paused 已暂停'
                          : 'Draft 草稿'}
                      </span>
                      {proj.tools.raceMode && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 font-medium">
                          🏁 Race Mode
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      title="删除项目"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(proj.id);
                      }}
                      className="p-1.5 rounded-lg opacity-40 hover:opacity-100 hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="font-bold text-base group-hover:text-emerald-400 transition">
                    {proj.name}
                  </h3>
                  <p className="text-xs opacity-65 line-clamp-2 leading-relaxed">
                    {proj.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-current/10 text-xs">
                  <span className="opacity-55">
                    更新于 {new Date(proj.updatedAt).toLocaleString('zh-CN', { hour12: false })}
                  </span>
                  <div className="flex items-center gap-3">
                    {proj.publish.status === 'live' && (
                      <a
                        href={`#/site/${proj.publish.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-emerald-400 hover:underline font-semibold flex items-center gap-1"
                      >
                        访问线上站点 <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <span className="font-semibold text-emerald-400">进入工作台 →</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
