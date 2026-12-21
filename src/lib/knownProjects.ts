import { buildReact2048, isLegacy2048, isReact2048 } from './game2048Project';
import { buildTaskBoard, PRIORITY_INTENT, TASK_INTENT, TIMER_INTENT } from './taskBoard';
import { isTaskPreview } from './taskStorage';

const GAME_INTENT = /\b2048\b/;

export function buildKnownProject(prompt: string, previous: string | null, brief: string, variant: 'A' | 'B'): string | null {
  if (!previous && GAME_INTENT.test(prompt)) return buildReact2048('Neon 2048 合成挑战', variant);
  if (previous && (isReact2048(previous) || isLegacy2048(previous) || GAME_INTENT.test(brief))) {
    if (isLegacy2048(previous) || /react|多文件|导出|export/i.test(prompt)) return buildReact2048('Neon 2048 合成挑战', variant);
    if (isReact2048(previous)) {
      if (/__atomsUndefinedCheckoutHandler/.test(prompt)) return previous;
      throw new Error('内置 React 2048 暂不支持这项对话改动；可以下载 React 源码继续编辑。');
    }
  }
  if (!previous && TASK_INTENT.test(prompt)) {
    return buildTaskBoard(TIMER_INTENT.test(prompt) ? 'FocusFlow 专注与任务看板' : '我的待办', variant, TIMER_INTENT.test(prompt), PRIORITY_INTENT.test(prompt));
  }
  const wantsPriority = PRIORITY_INTENT.test(prompt);
  const wantsStorage = /持久|保存|保留|刷新|persist|storage|reload|refresh/i.test(prompt);
  if (previous && (wantsPriority || wantsStorage) && (isTaskPreview(previous) || TASK_INTENT.test(brief) || /id=["']kanban-board["']/.test(previous))) {
    if (isTaskPreview(previous)) {
      if (!wantsPriority || previous.includes('data-priority="true"')) return previous;
      const timer = previous.includes('data-timer="true"');
      const title = timer ? 'FocusFlow 专注与任务看板' : '我的待办';
      const style = previous.includes('data-variant="B"') ? 'B' : variant;
      return buildTaskBoard(title, style, timer, true);
    }
    const timer = TIMER_INTENT.test(brief) || /timer-display|FocusFlow/.test(previous);
    return buildTaskBoard(timer ? 'FocusFlow 专注与任务看板' : '我的待办', variant, timer, wantsPriority);
  }
  if (isTaskPreview(previous)) {
    if (/__atomsUndefinedCheckoutHandler/.test(prompt)) return previous;
    throw new Error('内置任务看板暂不支持这项对话改动；可以在代码视图手动修改。');
  }
  return null;
}
