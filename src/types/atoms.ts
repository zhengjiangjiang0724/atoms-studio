export type AgentId = 'mike' | 'iris' | 'emma' | 'bob' | 'alex' | 'sarah';

export interface AgentPersona {
  id: AgentId;
  name: string;
  role: string;
  roleEn: string;
  badgeColor: string;
  avatarBg: string;
  tagline: string;
}

export const AGENT_PERSONAS: Record<AgentId, AgentPersona> = {
  mike: {
    id: 'mike',
    name: 'Mike',
    role: '团队负责人',
    roleEn: 'Team Leader',
    badgeColor: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
    avatarBg: 'from-sky-500 to-blue-600',
    tagline: '统筹任务简报、协调专家分工并把控交付里程碑',
  },
  iris: {
    id: 'iris',
    name: 'Iris',
    role: '深度研究员',
    roleEn: 'Deep Researcher',
    badgeColor: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30',
    avatarBg: 'from-cyan-500 to-teal-600',
    tagline: '挖掘真实场景需求信号、竞品基准与差异化切入点',
  },
  emma: {
    id: 'emma',
    name: 'Emma',
    role: '产品经理',
    roleEn: 'Product Manager',
    badgeColor: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
    avatarBg: 'from-amber-500 to-orange-600',
    tagline: '将模糊想法转化为清晰的产品范围、版块规格与交互流',
  },
  bob: {
    id: 'bob',
    name: 'Bob',
    role: '系统架构师',
    roleEn: 'Architect',
    badgeColor: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30',
    avatarBg: 'from-indigo-500 to-violet-600',
    tagline: '设计组件层次、设计令牌与客户端状态模型',
  },
  alex: {
    id: 'alex',
    name: 'Alex',
    role: '全栈工程师',
    roleEn: 'Engineer',
    badgeColor: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
    avatarBg: 'from-emerald-500 to-green-600',
    tagline: '编写可交互生产级应用代码、诊断运行时异常并交付构建版本',
  },
  sarah: {
    id: 'sarah',
    name: 'Sarah',
    role: 'SEO 专家',
    roleEn: 'SEO Specialist',
    badgeColor: 'text-rose-300 bg-rose-500/15 border-rose-500/30',
    avatarBg: 'from-rose-500 to-pink-600',
    tagline: '审查语义化结构、元数据与搜索引擎可见性评分',
  },
};

export type BuildMode = 'build' | 'plan';

export interface CreationToolsConfig {
  teamMode: boolean;
  raceMode: boolean;
  deepResearch: boolean;
}

export type ToolKind =
  | 'read'
  | 'research'
  | 'plan'
  | 'arch'
  | 'code'
  | 'verify'
  | 'seo'
  | 'fix';

export interface ActivityStep {
  id: string;
  label: string;
  tool: ToolKind;
  detail: string;
  durationMs: number;
}

export interface SeoReport {
  score: number;
  title: string;
  description: string;
  hasViewport: boolean;
  hasH1: boolean;
  semanticTags: string[];
  suggestions: string[];
}

export interface SecurityIssue {
  id: string;
  severity: 'high' | 'medium';
  label: string;
  snippet: string;
}

export interface SecurityScanReport {
  status: 'passed' | 'warning';
  checkedAt: number;
  issues: SecurityIssue[];
}

export type GenerationEngine =
  | 'custom-llm'
  | 'cloud-llm'
  | 'local-compiler'
  | 'visual-edit'
  | 'manual-edit'
  | 'seo-fix'
  | 'seed';

export interface RaceCandidate {
  key: 'A' | 'B';
  label: string;
  styleTag: string;
  description: string;
  code: string;
  engine: GenerationEngine;
}

export interface AppVersion {
  id: string;
  projectId: string;
  versionNumber: number;
  title: string;
  summary: string;
  code: string;
  engine: GenerationEngine;
  raceCandidates?: {
    A: RaceCandidate;
    B: RaceCandidate;
    selected?: 'A' | 'B';
  };
  seoReport: SeoReport;
  createdAt: number;
}

export interface PlanProposal {
  summary: string;
  modules: string[];
  techNotes: string;
  approved: boolean;
  originalPrompt: string;
}

export interface ChatMessage {
  id: string;
  projectId: string;
  sender: 'user' | AgentId;
  content: string;
  mentions?: AgentId[];
  activitySteps?: ActivityStep[];
  versionId?: string;
  planProposal?: PlanProposal;
  feedback?: 'up' | 'down' | null;
  createdAt: number;
}

export interface QueuedRequest {
  id: string;
  prompt: string;
  createdAt: number;
}

export interface PublishConfig {
  status: 'unpublished' | 'live' | 'paused';
  slug: string;
  publishedVersionId: string | null;
  showBadge: boolean;
  publishedAt: number | null;
}

export interface AtomsProject {
  id: string;
  name: string;
  description: string;
  mode: BuildMode;
  tools: CreationToolsConfig;
  activeVersionId: string | null;
  publish: PublishConfig;
  createdAt: number;
  updatedAt: number;
}

export interface ModelSettings {
  provider: 'auto' | 'custom';
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface RuntimeIssue {
  id: string;
  message: string;
  stack: string;
  line?: number;
  timestamp: number;
}

export interface SelectedDomElement {
  selector: string;
  tagName: string;
  text: string;
  color: string;
  backgroundColor: string;
  fontSize: string;
  borderRadius: string;
  outerHTML: string;
}

export interface StarterTemplate {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  prompt: string;
  recommendedTools?: Partial<CreationToolsConfig>;
  recommendedMode?: BuildMode;
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'cafe',
    badge: '官网落地页 · 官方示例',
    title: 'Maple Street 社区精品咖啡馆',
    subtitle: '含分类菜单点单购物车、营业时间状态与座位预约表单',
    prompt:
      '为社区咖啡馆 Maple Street Café 搭建一个高质感响应式网站：包含精品手冲与烘焙分类菜单（咖啡 $3、茶饮 $2、可颂 $4，支持加入点单篮实时算价）、周一至周六营业时间高亮提示、门店地址导览与到店座位预约功能，采用温暖奶油与烘焙棕配色。',
  },
  {
    id: 'pomodoro',
    badge: '效率应用 · 交互工具',
    title: 'FocusFlow 番茄钟与敏捷看板',
    subtitle: '含可调节专注倒计时、任务状态流转与今日专注统计',
    prompt:
      '打造一个极简高效的番茄工作法与个人任务看板应用 FocusFlow：支持 25分钟专注 / 5分钟短休 / 15分钟长休切换、环形进度倒计时与音效提示、待办/进行中/已完成三列任务卡片流转，以及今日完成番茄数统计面板。',
  },
  {
    id: 'saas-dashboard',
    badge: '数据仪表盘 · 推荐开启 Race',
    title: 'PulseMetrics SaaS 营收分析台',
    subtitle: '含 MRR 趋势图、客群漏斗筛选、实时交易表与 CSV 导出',
    prompt:
      '构建一个 SaaS 业务实时经营分析仪表盘 PulseMetrics：展示 MRR 月度经常性收入、净留存率 NRR、活跃订阅数核心指标卡，支持按季度/月度切换动态营收折线与柱状图表、客户套餐筛选搜索及一键导出 CSV 报表。',
    recommendedTools: { teamMode: true, raceMode: true },
  },
  {
    id: 'game-2048',
    badge: '互动小游戏 · 键盘/触屏',
    title: 'Neon 2048 赛博霓虹合成游戏',
    subtitle: '支持方向键与按钮操控、连击特效、最高分记录与撤销一步',
    prompt:
      '开发一个可直接游玩的赛博霓虹风 2048 网页小游戏：支持键盘方向键与屏幕方向控制按钮、数字方块合成动画、实时当前得分与历史最高分记录、撤销上一步（Undo）以及重新开局功能。',
  },
];
