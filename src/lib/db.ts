import {
  AppVersion,
  AtomsProject,
  ChatMessage,
  ModelSettings,
} from '../types/atoms';
import {
  buildMapleCafeHtml,
  buildSaasDashboardHtml,
} from './localCompiler';
import { analyzeSeo } from './sandboxBridge';

const DB_NAME = 'atoms_studio_db_v1';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('messages')) {
        const msgStore = db.createObjectStore('messages', { keyPath: 'id' });
        msgStore.createIndex('by_project', 'projectId', { unique: false });
      }
      if (!db.objectStoreNames.contains('versions')) {
        const verStore = db.createObjectStore('versions', { keyPath: 'id' });
        verStore.createIndex('by_project', 'projectId', { unique: false });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function txPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function txGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function txGet<T>(storeName: string, key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function ensureSeedData(): Promise<void> {
  const seeded = await txGet<{ key: string; value: boolean }>('meta', 'seeded_v1');
  if (seeded?.value) return;

  const existing = await txGetAll<AtomsProject>('projects');
  if (existing.length > 0) {
    await txPut('meta', { key: 'seeded_v1', value: true });
    return;
  }

  const now = Date.now();
  const cafeId = 'proj-maple-cafe';
  const v1Code = buildMapleCafeHtml({ theme: 'warm', saturdayHour: '8:00 AM - 2:00 PM' });
  const v2Code = buildMapleCafeHtml({ theme: 'emerald', saturdayHour: '9:00 AM - 2:00 PM' });

  const v1: AppVersion = {
    id: 'ver-cafe-1',
    projectId: cafeId,
    versionNumber: 1,
    title: '发布上线主视觉与点单菜单',
    summary: '完成烘焙暖棕主题首页、6 款现萃饮品与烘焙分类筛选、实时点单篮算价及周一至周六营业时间表。',
    code: v1Code,
    engine: 'seed',
    seoReport: analyzeSeo(v1Code),
    createdAt: now - 3600_000,
  };

  const v2: AppVersion = {
    id: 'ver-cafe-2',
    projectId: cafeId,
    versionNumber: 2,
    title: '统一森林绿主题并更新周六营业时间',
    summary: '按跟进指令将全站升级为森林翡翠绿视觉体系，并将周六开门时间调整为 9:00 AM，保留工作日时间与购物车预订状态。',
    code: v2Code,
    engine: 'seed',
    seoReport: analyzeSeo(v2Code),
    createdAt: now - 1800_000,
  };

  const cafeProject: AtomsProject = {
    id: cafeId,
    name: 'Maple Street Café 社区精品咖啡馆',
    description: '包含分类点单购物车、营业时间导览与到店留座预约的响应式品牌官网',
    mode: 'build',
    tools: { teamMode: true, raceMode: false, deepResearch: false },
    activeVersionId: v2.id,
    publish: {
      status: 'live',
      slug: 'maple-street-cafe',
      publishedVersionId: v2.id,
      showBadge: true,
      publishedAt: now - 1500_000,
    },
    createdAt: now - 3600_000,
    updatedAt: now - 1500_000,
  };

  const cafeMessages: ChatMessage[] = [
    {
      id: 'msg-cafe-1',
      projectId: cafeId,
      sender: 'user',
      content:
        '为社区咖啡馆 Maple Street Café 搭建一个单页响应式官网：周一至周五 8am-4pm，周六 8am-2pm，周日店休；咖啡 $3、茶饮 $2、可颂 $4，地址 123 Example Street, Sampletown，支持在线点单篮与留座预约。',
      createdAt: now - 3590_000,
    },
    {
      id: 'msg-cafe-2',
      projectId: cafeId,
      sender: 'mike',
      mentions: ['emma', 'bob', 'alex', 'sarah'],
      content:
        '收到！我已将 Maple Street Café 官网拆解为标准交付简报：核心目标是让手机访客在 3 秒内查到菜单价格、营业时间与门店位置，并提供顺畅的自提点单篮体验。请 @emma 梳理版块规格，@bob 制定组件结构，随后交由 @alex 编码实现并由 @sarah 完成 SEO 核验。',
      activitySteps: [
        {
          id: 'st-1',
          label: '解析用户业务诉求与移动端约束',
          tool: 'read',
          detail: '提取核心实体：菜单定价 ($3/$2/$4)、分时段营业表、地址导览与预约表单',
          durationMs: 420,
        },
        {
          id: 'st-2',
          label: '编排多智能体协作流水线',
          tool: 'plan',
          detail: '分派 Emma → Bob → Alex → Sarah 四阶段构建链路',
          durationMs: 310,
        },
      ],
      createdAt: now - 3580_000,
    },
    {
      id: 'msg-cafe-3',
      projectId: cafeId,
      sender: 'emma',
      content:
        '已拟定产品版块规格：\n1. **首屏品牌主视觉**：突出街角手工烘焙定位与快捷锚点；\n2. **分类点单菜单**：支持「全部 / 现萃饮品 / 手作烘焙」筛选与点单篮实时计价；\n3. **营业时间与到店留座**：清晰区分工作日、周六与周日店休状态，右侧集成一键留座表单。',
      activitySteps: [
        {
          id: 'st-3',
          label: '输出 PRD 版块与用户转化路径',
          tool: 'plan',
          detail: '定义首屏 CTA → 菜单加购 → 自提结算 / 座位预约双闭环',
          durationMs: 560,
        },
      ],
      createdAt: now - 3570_000,
    },
    {
      id: 'msg-cafe-4',
      projectId: cafeId,
      sender: 'alex',
      content:
        '已完成首版全量交互代码开发与沙箱渲染自检：点单篮加减数量、分类过滤与留座提示均可在右侧 Preview 中直接点击体验。',
      versionId: v1.id,
      activitySteps: [
        {
          id: 'st-4',
          label: '设计响应式 Tailwind 布局与状态模型',
          tool: 'arch',
          detail: '构建 ITEMS 商品目录、cart 响应式状态与模态结算弹层',
          durationMs: 680,
        },
        {
          id: 'st-5',
          label: '编写完整 index.html 交互应用',
          tool: 'code',
          detail: '输出 210+ 行自包含 HTML5 + Tailwind + 原生 JS 代码',
          durationMs: 1450,
        },
        {
          id: 'st-6',
          label: '沙箱 DOM 挂载与零报错校验',
          tool: 'verify',
          detail: '验证分类切换、购物车算价与表单提交回调通过',
          durationMs: 390,
        },
      ],
      feedback: 'up',
      createdAt: now - 3550_000,
    },
    {
      id: 'msg-cafe-5',
      projectId: cafeId,
      sender: 'user',
      content: '把整站主题改成森林绿色系，另外周六开门时间改成早上 9:00 AM，工作日营业时间保持不变。',
      createdAt: now - 1850_000,
    },
    {
      id: 'msg-cafe-6',
      projectId: cafeId,
      sender: 'mike',
      mentions: ['alex', 'sarah'],
      content:
        '明白！这是一次基于版本 1 的增量样式与营业时间迭代。请 @alex 在完整保留点单购物车与留座逻辑的前提下切换为森林翡翠绿主题并更新周六时段，随后由 @sarah 复核元数据。',
      activitySteps: [
        {
          id: 'st-7',
          label: '对比 v1 基线制定增量修改简报',
          tool: 'read',
          detail: '锁定变更范围：主色令牌 amber → emerald；周六时段 8:00 AM → 9:00 AM',
          durationMs: 350,
        },
      ],
      createdAt: now - 1830_000,
    },
    {
      id: 'msg-cafe-7',
      projectId: cafeId,
      sender: 'alex',
      content:
        '已在 v1 代码基础上完成增量更新：全站主色调、徽章与交互按钮已统一为森林翡翠绿，周六营业时段已更新为 `9:00 AM - 2:00 PM`（周一至周五保持 `8:00 AM - 4:00 PM`）。你可以随时点击历史消息上的「还原」按钮对比 v1 与 v2。',
      versionId: v2.id,
      activitySteps: [
        {
          id: 'st-8',
          label: '增量重构主题色令牌与营业时间节点',
          tool: 'code',
          detail: '更新配色体系并精确修改 #sat-hours 节点内容',
          durationMs: 1120,
        },
        {
          id: 'st-9',
          label: '回归校验原有购物车与预约表单',
          tool: 'verify',
          detail: '确认既有交互状态无回归异常',
          durationMs: 340,
        },
      ],
      createdAt: now - 1810_000,
    },
    {
      id: 'msg-cafe-8',
      projectId: cafeId,
      sender: 'sarah',
      content: `SEO 与结构化审查已完成（得分：**${v2.seoReport.score}/100**）：已包含语义化 \`<header>\` / \`<main>\` / \`<section>\` / \`<footer>\` 标签、移动端视口声明及门店地址描述，可直接通过右上角 Publish 发布上线。`,
      activitySteps: [
        {
          id: 'st-10',
          label: '扫描页面 Title / Meta / 语义化标签树',
          tool: 'seo',
          detail: `SEO 综合健康度 ${v2.seoReport.score} 分`,
          durationMs: 290,
        },
      ],
      createdAt: now - 1800_000,
    },
  ];

  // Second showcase project demonstrating Race Mode A/B comparison out-of-the-box!
  const saasId = 'proj-pulse-saas';
  const saasCodeA = buildSaasDashboardHtml('PulseMetrics SaaS 实时营收分析台', 'A');
  const saasCodeB = buildSaasDashboardHtml('PulseMetrics SaaS 实时营收分析台', 'B');
  const saasV1: AppVersion = {
    id: 'ver-saas-1',
    projectId: saasId,
    versionNumber: 1,
    title: 'Race Mode 双方案竞速构建：SaaS 经营分析台',
    summary: '并行生成「方案 A：暗夜高对比数据舱」与「方案 B：清爽商务浅色架构」，均支持季度/全年切换、客户搜索与 CSV 导出。',
    code: saasCodeA,
    engine: 'seed',
    raceCandidates: {
      A: {
        key: 'A',
        label: '方案 A · 暗夜高对比数据舱',
        styleTag: 'Dark Obsidian UI',
        description: '深色低眩光高对比布局，突出渐变柱状趋势与实时金额指标',
        code: saasCodeA,
        engine: 'seed',
      },
      B: {
        key: 'B',
        label: '方案 B · 清爽商务浅色架构',
        styleTag: 'Clean Enterprise UI',
        description: '高可读性浅色卡片架构，适合日间汇报与管理层周会投屏',
        code: saasCodeB,
        engine: 'seed',
      },
    },
    seoReport: analyzeSeo(saasCodeA),
    createdAt: now - 900_000,
  };

  const saasProject: AtomsProject = {
    id: saasId,
    name: 'PulseMetrics SaaS 营收分析台',
    description: '开启 Race Mode 并行构建的双风格 SaaS 财务指标与客户留存看板',
    mode: 'build',
    tools: { teamMode: true, raceMode: true, deepResearch: true },
    activeVersionId: saasV1.id,
    publish: {
      status: 'unpublished',
      slug: 'pulse-metrics-saas',
      publishedVersionId: null,
      showBadge: true,
      publishedAt: null,
    },
    createdAt: now - 950_000,
    updatedAt: now - 900_000,
  };

  const saasMessages: ChatMessage[] = [
    {
      id: 'msg-saas-1',
      projectId: saasId,
      sender: 'user',
      content:
        '构建一个 SaaS 业务实时经营分析仪表盘 PulseMetrics：展示 MRR、NRR、活跃企业数，支持季度/全年切换动态图表、客户搜索与导出 CSV（开启 Race Mode 对比两套视觉方案）。',
      createdAt: now - 940_000,
    },
    {
      id: 'msg-saas-2',
      projectId: saasId,
      sender: 'iris',
      content:
        '深度调研洞察：B2B SaaS 管理者高频关注 **MRR 增长斜率** 与 **NRR 净收入留存（>110% 为健康扩张线）**。建议同时提供深色监控舱与浅色汇报版两种视觉形态供团队选型。',
      activitySteps: [
        {
          id: 'st-s1',
          label: '调研 SaaS 核心北极星指标与看板范式',
          tool: 'research',
          detail: '锁定 MRR / NRR / Churn / LTV:CAC 四大核心指标卡与客户分层表',
          durationMs: 610,
        },
      ],
      createdAt: now - 930_000,
    },
    {
      id: 'msg-saas-3',
      projectId: saasId,
      sender: 'alex',
      content:
        '🏁 **Race Mode 双方案并行构建已完成**！你可以在右侧 `Race 竞速对比` 视图中并排体验「方案 A（暗夜数据舱）」与「方案 B（清爽商务版）」，点击任一方案的「选定胜出方案」即可固化为主分支继续迭代。',
      versionId: saasV1.id,
      activitySteps: [
        {
          id: 'st-s2',
          label: '并行编译方案 A（Dark Obsidian 数据舱）',
          tool: 'code',
          detail: '构建深色高对比指标卡、动态柱状图与 CSV 导出器',
          durationMs: 1320,
        },
        {
          id: 'st-s3',
          label: '并行编译方案 B（Clean Enterprise 商务浅色）',
          tool: 'code',
          detail: '构建浅色卡片网格与即时搜索过滤器',
          durationMs: 1280,
        },
      ],
      createdAt: now - 900_000,
    },
  ];

  await txPut('projects', cafeProject);
  await txPut('versions', v1);
  await txPut('versions', v2);
  for (const m of cafeMessages) await txPut('messages', m);

  await txPut('projects', saasProject);
  await txPut('versions', saasV1);
  for (const m of saasMessages) await txPut('messages', m);

  await txPut('meta', { key: 'seeded_v1', value: true });
}

export async function listProjects(): Promise<AtomsProject[]> {
  await ensureSeedData();
  const all = await txGetAll<AtomsProject>('projects');
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<AtomsProject | undefined> {
  await ensureSeedData();
  return txGet<AtomsProject>('projects', id);
}

export async function getProjectBySlug(slug: string): Promise<AtomsProject | undefined> {
  await ensureSeedData();
  const all = await txGetAll<AtomsProject>('projects');
  return all.find((p) => p.publish.slug === slug);
}

export async function saveProject(project: AtomsProject): Promise<void> {
  await txPut('projects', { ...project, updatedAt: Date.now() });
}

export async function deleteProject(id: string): Promise<void> {
  const db = await openDb();
  const msgs = await listMessages(id);
  const vers = await listVersions(id);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['projects', 'messages', 'versions'], 'readwrite');
    tx.objectStore('projects').delete(id);
    for (const m of msgs) tx.objectStore('messages').delete(m.id);
    for (const v of vers) tx.objectStore('versions').delete(v.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listMessages(projectId: string): Promise<ChatMessage[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('messages', 'readonly');
    const idx = tx.objectStore('messages').index('by_project');
    const req = idx.getAll(projectId);
    req.onsuccess = () => {
      const list = (req.result as ChatMessage[]).sort((a, b) => a.createdAt - b.createdAt);
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveMessage(msg: ChatMessage): Promise<void> {
  await txPut('messages', msg);
}

export async function listVersions(projectId: string): Promise<AppVersion[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('versions', 'readonly');
    const idx = tx.objectStore('versions').index('by_project');
    const req = idx.getAll(projectId);
    req.onsuccess = () => {
      const list = (req.result as AppVersion[]).sort(
        (a, b) => a.versionNumber - b.versionNumber
      );
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveVersion(ver: AppVersion): Promise<void> {
  await txPut('versions', ver);
}

const DEFAULT_MODEL_SETTINGS: ModelSettings = {
  provider: 'auto',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
};

export async function getModelSettings(): Promise<ModelSettings> {
  const rec = await txGet<{ key: string; value: ModelSettings }>('meta', 'model_settings');
  return rec?.value || DEFAULT_MODEL_SETTINGS;
}

export async function saveModelSettings(settings: ModelSettings): Promise<void> {
  await txPut('meta', { key: 'model_settings', value: settings });
}

export async function exportWorkspaceBackup(): Promise<string> {
  const projects = await txGetAll<AtomsProject>('projects');
  const messages = await txGetAll<ChatMessage>('messages');
  const versions = await txGetAll<AppVersion>('versions');
  return JSON.stringify(
    { exportedAt: new Date().toISOString(), projects, messages, versions },
    null,
    2
  );
}

export async function importWorkspaceBackup(jsonText: string): Promise<number> {
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed.projects)) {
    throw new Error('备份文件格式无效：缺少 projects 数组');
  }
  for (const p of parsed.projects) await txPut('projects', p);
  for (const m of parsed.messages || []) await txPut('messages', m);
  for (const v of parsed.versions || []) await txPut('versions', v);
  return parsed.projects.length;
}
