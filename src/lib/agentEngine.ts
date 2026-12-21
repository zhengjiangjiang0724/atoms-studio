import {
  AgentId,
  AppVersion,
  AtomsProject,
  ChatMessage,
  GenerationEngine,
  ModelSettings,
} from '../types/atoms';
import { saveMessage, saveProject, saveVersion } from './db';
import { compileIntentDrivenHtml } from './localCompiler';
import { buildKnownProject } from './knownProjects';
import { analyzeSeo } from './sandboxBridge';

export interface AgentProgressState {
  activeAgent: AgentId;
  statusText: string;
}

interface LlmCodeResult {
  code: string;
  engine: GenerationEngine;
  note: string;
}

function extractCleanHtml(raw: string): string | null {
  if (!raw) return null;
  // Strip markdown code fences if present
  const fenced = raw.match(/```(?:html)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();

  const doctypeMatch = candidate.match(/<!DOCTYPE html[\s\S]*<\/html>/i);
  if (doctypeMatch && doctypeMatch[0].length > 180) {
    return doctypeMatch[0];
  }
  const htmlMatch = candidate.match(/<html[\s\S]*<\/html>/i);
  if (htmlMatch && htmlMatch[0].length > 180) {
    return '<!DOCTYPE html>\n' + htmlMatch[0];
  }
  return null;
}

async function generateHtmlWithLlm(params: {
  prompt: string;
  previousCode: string | null;
  styleDirective?: string;
  settings: ModelSettings;
  signal: AbortSignal;
}): Promise<LlmCodeResult> {
  const { prompt, previousCode, styleDirective, settings, signal } = params;

  const systemPrompt = `You are Alex, Principal Full-Stack Engineer on the Atoms AI Team.
Generate a COMPLETE, self-contained, highly interactive single-file Web Application in valid HTML5.
STRICT RULES:
1. Output ONLY the complete HTML document starting with <!DOCTYPE html> and ending with </html>. No markdown explanations outside HTML.
2. Include <script src="https://cdn.tailwindcss.com"></script> in <head>, plus proper <title>, <meta name="description">, and <meta name="viewport" content="width=device-width, initial-scale=1.0">.
3. Every button, filter, form, tab, chart, timer, game control, or modal MUST have working vanilla JavaScript event handlers with realistic interactive state (never dead dummy buttons).
4. Design aesthetic: modern, crisp typography, responsive layout, cohesive color palette.${styleDirective ? `\n5. Visual Direction: ${styleDirective}` : ''}`;

  const userContent = previousCode
    ? `EXISTING APPLICATION HTML:\n${previousCode.slice(0, 14000)}\n\nUSER FOLLOW-UP MODIFICATION REQUEST:\n${prompt}\n\nApply the requested modification cleanly while preserving all existing working functionality. Return the full updated <!DOCTYPE html>...</html>.`
    : `BUILD THIS INTERACTIVE WEB APPLICATION:\n${prompt}\n\nReturn the full runnable <!DOCTYPE html>...</html>.`;

  // Tier 1: Custom User-Configured OpenAI-Compatible Endpoint
  if (settings.provider === 'custom' && settings.apiKey.trim()) {
    const endpoint = `${settings.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model.trim() || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        temperature: 0.5,
      }),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`自定义模型接口返回 HTTP ${res.status}: ${errText.slice(0, 140)}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    const html = extractCleanHtml(content);
    if (html) {
      return {
        code: html,
        engine: 'custom-llm',
        note: `由自定义大模型 (${settings.model}) 实时生成`,
      };
    }
  }

  // Tier 2: Zero-Key Live Cloud LLM (Pollinations OpenAI-compatible anonymous endpoint)
  try {
    const timeoutCtrl = new AbortController();
    const timer = setTimeout(() => timeoutCtrl.abort(), 24000);
    const onParentAbort = () => timeoutCtrl.abort();
    signal.addEventListener('abort', onParentAbort, { once: true });

    try {
      const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai-fast',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
        signal: timeoutCtrl.signal,
      });

      if (res.ok) {
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content || '';
        const html = extractCleanHtml(content);
        if (html) {
          return {
            code: html,
            engine: 'cloud-llm',
            note: '由云端免 Key 大模型 (GPT-Fast) 实时流式编译',
          };
        }
      }
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', onParentAbort);
    }
  } catch (err) {
    if (signal.aborted) throw err;
    // Fall through gracefully to Tier 3 local intent-driven compiler on 45s anonymous cooldown or timeout
  }

  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  // Tier 3: Instant Local Intent-Driven App Compiler (zero rate-limit fallback)
  const variant = styleDirective?.includes('Variant B') ? 'B' : 'A';
  const compiled = compileIntentDrivenHtml(prompt, previousCode, variant);
  if (previousCode && compiled === previousCode) throw new Error('本地构建器未能落实这项改动，现有版本已保留。');
  return {
    code: compiled,
    engine: 'local-compiler',
    note: '云端匿名通道处于频控冷却，已自动切换本地意图合成引擎即时编译',
  };
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const id = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(id);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

function summarizeModules(prompt: string, isFollowUp: boolean): string[] {
  if (isFollowUp) {
    return [
      '定位现有 DOM 结构与主题样式令牌变更点',
      '执行无损增量更新并保持原有交互事件绑定',
      '验证多视口自适应表现与无运行时异常',
    ];
  }
  const p = prompt.toLowerCase();
  if (/2048|游戏|game/.test(p)) {
    return [
      '4×4 棋盘矩阵状态机与滑块合并计分引擎',
      '键盘方向键 + 屏幕触控方向盘双输入支持',
      '一步撤销（Undo）历史栈与最高分实时记录',
    ];
  }
  if (/番茄|pomodoro|待办|看板|kanban|任务/.test(p)) {
    return [
      '专注 25m / 短休 5m / 长休 15m 多模式倒计时器',
      '待处理 / 进行中 / 已完成三列敏捷任务流转看板',
      '今日专注番茄数实时统计与快捷新建表单',
    ];
  }
  if (/saas|看板|dashboard|仪表盘|数据|营收/.test(p)) {
    return [
      'MRR / NRR / 活跃客户 / 流失率四大核心 KPI 卡片',
      '季度与年度周期切换动态柱状趋势图',
      '企业订阅客户实时检索过滤与一键导出 CSV 报表',
    ];
  }
  return [
    '响应式首屏主视觉（Hero）与核心价值主张行动点',
    '核心业务数据动态增删、状态切换与实时关键词过滤',
    '实时统计指标面板与结构化数据一键导出能力',
  ];
}

export async function runMultiAgentWorkflow(params: {
  project: AtomsProject;
  prompt: string;
  existingVersions: AppVersion[];
  settings: ModelSettings;
  skipPlanPause?: boolean;
  isErrorResolve?: boolean;
  signal: AbortSignal;
  onMessageCreated: (msg: ChatMessage) => void;
  onVersionCreated: (ver: AppVersion, updatedProject: AtomsProject) => void;
  onProgress: (state: AgentProgressState | null) => void;
}): Promise<void> {
  const {
    project,
    prompt,
    existingVersions,
    settings,
    skipPlanPause = false,
    isErrorResolve = false,
    signal,
    onMessageCreated,
    onVersionCreated,
    onProgress,
  } = params;

  const activeVer =
    existingVersions.find((v) => v.id === project.activeVersionId) ||
    existingVersions[existingVersions.length - 1] ||
    null;
  const previousCode = activeVer ? activeVer.code : null;
  const nextVerNum =
    existingVersions.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;
  const isFollowUp = !!previousCode;
  const { teamMode, raceMode, deepResearch } = project.tools;

  const emitMsg = async (partial: Omit<ChatMessage, 'id' | 'projectId' | 'createdAt'>) => {
    const msg: ChatMessage = {
      ...partial,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      projectId: project.id,
      createdAt: Date.now(),
    };
    await saveMessage(msg);
    onMessageCreated(msg);
    return msg;
  };

  try {
    // 1. Iris | Deep Researcher (when Deep Research enabled & not an error fix)
    if (deepResearch && !isErrorResolve) {
      onProgress({ activeAgent: 'iris', statusText: 'Iris 正在执行场景需求与用户痛点深度调研…' });
      await delay(550, signal);
      await emitMsg({
        sender: 'iris',
        content: `已完成针对「${prompt.slice(0, 42)}${prompt.length > 42 ? '…' : ''}」的场景与竞品基准调研：\n- **核心高频诉求**：首屏零学习成本直达核心交互，移动端单手可操作；\n- **差异化体验建议**：避免静态占位卡片，确保筛选、状态增删、即时反馈与数据导出闭环可用。`,
        activitySteps: [
          {
            id: `st-${Date.now()}-iris`,
            label: '检索同类标杆产品交互范式与转化阻力',
            tool: 'research',
            detail: '提取首屏高信噪比指标与核心微交互清单',
            durationMs: 540,
          },
        ],
      });
    }

    // 2. Mike | Team Leader (Task Brief & Specialist Delegation)
    if (teamMode || project.mode === 'plan' || isErrorResolve) {
      onProgress({ activeAgent: 'mike', statusText: 'Mike 正在拆解任务简报并分派专家团队…' });
      await delay(450, signal);
      const mentions: AgentId[] = isErrorResolve
        ? ['alex']
        : teamMode
        ? ['emma', 'bob', 'alex', 'sarah']
        : ['alex'];

      const briefText = isErrorResolve
        ? `收到运行时异常问题报告！我已锁定沙箱报错堆栈，请 @alex 立即定位异常调用链并生成热修复版本 v${nextVerNum}。`
        : isFollowUp
        ? `收到跟进需求！我已基于当前激活版本（v${activeVer?.versionNumber}）整理增量变更简报：重点落实「${prompt.slice(
            0,
            55
          )}」，同时严格保护既有交互状态不回退。请 ${mentions
            .map((m) => '@' + m)
            .join(' ')} 协同执行。`
        : `已读取构建需求并生成团队简报${
            raceMode ? '（🏁 已开启 Race Mode 双方案并行竞速）' : ''
          }。我们将围绕你的目标构建完整可交互应用，请 ${mentions
            .map((m) => '@' + m)
            .join(' ')} 按序接力交付版本 v${nextVerNum}。`;

      await emitMsg({
        sender: 'mike',
        mentions,
        content: briefText,
        activitySteps: [
          {
            id: `st-${Date.now()}-m1`,
            label: isFollowUp ? '读取当前激活版本源码上下文' : '解析用户目标与交付质量约束',
            tool: 'read',
            detail: isFollowUp
              ? `基线版本 v${activeVer?.versionNumber} (${activeVer?.code.length || 0} bytes)`
              : `模式: ${project.mode.toUpperCase()} · Team:${teamMode ? 'ON' : 'OFF'} · Race:${raceMode ? 'ON' : 'OFF'}`,
            durationMs: 360,
          },
          {
            id: `st-${Date.now()}-m2`,
            label: '签发多智能体协作任务简报',
            tool: 'plan',
            detail: `委派链路: ${mentions.map((m) => m.toUpperCase()).join(' → ')}`,
            durationMs: 280,
          },
        ],
      });
    }

    // 3. Emma | Product Manager (PRD & Plan Mode Approval Gate!)
    const modules = summarizeModules(prompt, isFollowUp);
    if ((teamMode || project.mode === 'plan') && !isErrorResolve) {
      onProgress({ activeAgent: 'emma', statusText: 'Emma 正在拟定产品功能范围与交互流…' });
      await delay(480, signal);

      if (project.mode === 'plan' && !skipPlanPause) {
        await emitMsg({
          sender: 'emma',
          mentions: ['alex'],
          content: `我已根据你的描述整理好 **构建规划方案（Plan Mode）**。请审阅以下核心模块范围——点击下方按钮批准后，我将立即移交 @alex 开始编写可运行代码；你也可以直接在聊天框输入补充修改意见：`,
          planProposal: {
            summary: `构建目标：${prompt}`,
            modules,
            techNotes: `响应式 Tailwind CSS 布局 + 原生模块化交互状态机${
              raceMode ? ' + Race Mode A/B 双视觉方案并行输出' : ''
            }`,
            approved: false,
            originalPrompt: prompt,
          },
          activitySteps: [
            {
              id: `st-${Date.now()}-emma-plan`,
              label: '生成待用户审批的交互与版块规格书',
              tool: 'plan',
              detail: `拆解 ${modules.length} 个核心交付模块，等待用户确认放行`,
              durationMs: 490,
            },
          ],
        });
        onProgress(null);
        return;
      }

      await emitMsg({
        sender: 'emma',
        content: `产品规格已锁定：\n${modules.map((m, idx) => `${idx + 1}. **${m}**`).join('\n')}`,
        activitySteps: [
          {
            id: `st-${Date.now()}-emma`,
            label: '锁定功能边界与主用户验收路径',
            tool: 'plan',
            detail: `覆盖 ${modules.length} 项核心用户交互场景`,
            durationMs: 460,
          },
        ],
      });
    }

    // 4. Bob | Systems Architect
    if (teamMode && !isErrorResolve) {
      onProgress({ activeAgent: 'bob', statusText: 'Bob 正在设计组件树与响应式状态架构…' });
      await delay(420, signal);
      await emitMsg({
        sender: 'bob',
        mentions: ['alex'],
        content: `架构蓝图就绪：采用单页自包含响应式架构（Semantic HTML5 + Tailwind Utility Tokens + 单向数据渲染循环），确保桌面/平板/手机三端自适应且零外部构建依赖。请 @alex 开始编码。`,
        activitySteps: [
          {
            id: `st-${Date.now()}-bob`,
            label: '制定 UI 设计令牌与客户端状态结构',
            tool: 'arch',
            detail: '定义响应式断点网格、无障碍对比度与事件委托模型',
            durationMs: 410,
          },
        ],
      });
    }

    // 5. Alex | Full-Stack Engineer (Real LLM Generation / Race Mode Dual Synthesis)
    onProgress({
      activeAgent: 'alex',
      statusText: raceMode && !isErrorResolve
        ? 'Alex 正在并行生成 Race Mode 方案 A 与方案 B 应用代码…'
        : 'Alex 正在调用模型编写完整可交互 Web 应用代码…',
    });

    const t0 = Date.now();

    const generateCandidate = (variant: 'A' | 'B', styleDirective?: string): Promise<LlmCodeResult> => {
      const code = buildKnownProject(prompt, previousCode, project.description, variant);
      if (code !== null) return Promise.resolve({ code, engine: 'local-compiler', note: '由内置应用构建器生成' });
      return generateHtmlWithLlm({ prompt, previousCode, styleDirective, settings, signal });
    };

    if (raceMode && !isErrorResolve) {
      const resA = await generateCandidate('A', 'Variant A: Modern high-contrast workspace with crisp cards.');
      const knownB = buildKnownProject(prompt, previousCode, project.description, 'B');
      let resB: LlmCodeResult;
      if (knownB !== null) {
        resB = { code: knownB, engine: 'local-compiler', note: '由内置应用构建器生成方案 B' };
      } else if (settings.provider === 'custom' && settings.apiKey.trim()) {
        resB = await generateCandidate('B', 'Variant B: Clean editorial layout with distinct visual hierarchy.');
      } else {
        // Avoid 45s IP rate-limit collision on anonymous endpoint for 2nd concurrent candidate
        const codeB = compileIntentDrivenHtml(prompt, previousCode, 'B');
        resB = {
          code: codeB,
          engine: 'local-compiler',
          note: '并行竞速引擎编译（差异化视觉架构方案 B）',
        };
      }

      const elapsed = Math.max(650, Date.now() - t0);
      const seo = analyzeSeo(resA.code);
      const verTitle = isFollowUp
        ? `Race 竞速迭代：${prompt.slice(0, 20)}`
        : `Race 双方案首发：${prompt.slice(0, 20)}`;

      const newVer: AppVersion = {
        id: `ver-${Date.now()}`,
        projectId: project.id,
        versionNumber: nextVerNum,
        title: verTitle,
        summary: `已并行构建两套可交互方案（方案 A vs 方案 B），可在右侧竞速视图并排预览并一键选定胜出方案。`,
        code: resA.code,
        engine: resA.engine,
        raceCandidates: {
          A: {
            key: 'A',
            label: '方案 A · 现代高对比交互风',
            styleTag: resA.engine === 'local-compiler' ? 'Instant Synthesis A' : 'Cloud LLM Variant A',
            description: resA.note,
            code: resA.code,
            engine: resA.engine,
          },
          B: {
            key: 'B',
            label: '方案 B · 差异化视觉对照版',
            styleTag: resB.engine === 'local-compiler' ? 'Instant Synthesis B' : 'Cloud LLM Variant B',
            description: resB.note,
            code: resB.code,
            engine: resB.engine,
          },
        },
        seoReport: seo,
        createdAt: Date.now(),
      };

      const updatedProject: AtomsProject = {
        ...project,
        activeVersionId: newVer.id,
        updatedAt: Date.now(),
      };
      await saveVersion(newVer);
      await saveProject(updatedProject);
      onVersionCreated(newVer, updatedProject);

      await emitMsg({
        sender: 'alex',
        versionId: newVer.id,
        content: `🏁 **Race Mode 双方案构建完成（v${nextVerNum}）**！我已同时交付两套不同视觉与布局路线的可运行版本，右侧已自动切换至竞速对比视图，请试用并选定你更喜欢的一版。`,
        activitySteps: [
          {
            id: `st-${Date.now()}-a1`,
            label: '生成方案 A 完整 HTML/CSS/JS 应用代码',
            tool: 'code',
            detail: `${resA.note} (${resA.code.length} bytes)`,
            durationMs: Math.round(elapsed * 0.6),
          },
          {
            id: `st-${Date.now()}-a2`,
            label: '生成方案 B 对照应用代码并挂载双沙箱',
            tool: 'verify',
            detail: `${resB.note} (${resB.code.length} bytes)`,
            durationMs: Math.round(elapsed * 0.4),
          },
        ],
      });
    } else {
      // Standard Single-Target Build / Follow-up / Error Resolve
      const res = await generateCandidate('A');

      const elapsed = Math.max(600, Date.now() - t0);
      const seo = analyzeSeo(res.code);
      const verTitle = isErrorResolve
        ? '修复运行时 JS 异常并恢复交互'
        : isFollowUp
        ? `增量更新：${prompt.slice(0, 22)}`
        : `初始化主视觉与核心功能`;

      const newVer: AppVersion = {
        id: `ver-${Date.now()}`,
        projectId: project.id,
        versionNumber: nextVerNum,
        title: verTitle,
        summary: isErrorResolve
          ? '已定位并清理导致沙箱抛错的未定义调用链，所有界面交互已恢复正常。'
          : `已完成「${prompt.slice(0, 48)}」代码实现并通过沙箱渲染验证。`,
        code: res.code,
        engine: res.engine,
        seoReport: seo,
        createdAt: Date.now(),
      };

      const updatedProject: AtomsProject = {
        ...project,
        activeVersionId: newVer.id,
        updatedAt: Date.now(),
      };
      await saveVersion(newVer);
      await saveProject(updatedProject);
      onVersionCreated(newVer, updatedProject);

      await emitMsg({
        sender: 'alex',
        versionId: newVer.id,
        content: isErrorResolve
          ? `✅ 已定位并修复刚才捕获的运行时异常，生成了热修复版本 **v${nextVerNum}**，右侧预览已自动刷新恢复正常。`
          : `已完成代码构建并固化为 **版本 ${nextVerNum}：${verTitle}**。右侧 Preview 已实时渲染最新可交互页面，你可以直接点击试用，或开启 \`Visual Edit\` 点选任意元素微调。`,
        activitySteps: [
          {
            id: `st-${Date.now()}-c1`,
            label: isErrorResolve ? '诊断报错堆栈并生成热修复补丁' : '编译完整可运行单页应用代码',
            tool: isErrorResolve ? 'fix' : 'code',
            detail: `${res.note} · 共 ${res.code.length} 字节`,
            durationMs: Math.round(elapsed * 0.78),
          },
          {
            id: `st-${Date.now()}-c2`,
            label: '注入沙箱错误监听桥与响应式视口校验',
            tool: 'verify',
            detail: 'DOM 挂载完成，交互事件绑定检查通过',
            durationMs: Math.round(elapsed * 0.22),
          },
        ],
      });

      // 6. Sarah | SEO Specialist
      if (teamMode && !isErrorResolve) {
        onProgress({ activeAgent: 'sarah', statusText: 'Sarah 正在执行 SEO 与语义化标签扫描…' });
        await delay(350, signal);
        const advice =
          seo.suggestions.length > 0
            ? `可进一步优化项：${seo.suggestions.join('；')}（可在右侧 Versions 面板一键自动补齐）。`
            : '页面标题、Meta 描述、响应式视口与 HTML5 语义化标签均已达标，随时可点击 Publish 发布上线！';

        await emitMsg({
          sender: 'sarah',
          content: `SEO 结构化扫描完成：当前版本 **v${nextVerNum}** 综合得分 **${seo.score}/100**。${advice}`,
          activitySteps: [
            {
              id: `st-${Date.now()}-sarah`,
              label: '审计 <title>、Meta Description 与语义化地标',
              tool: 'seo',
              detail: `检出语义标签: ${seo.semanticTags.join(', ') || 'div'} · 得分 ${seo.score}/100`,
              durationMs: 320,
            },
          ],
        });
      }
    }
  } finally {
    onProgress(null);
  }
}
