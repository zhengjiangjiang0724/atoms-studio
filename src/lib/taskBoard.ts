import runtime from './taskRuntime.js?raw';
import { isTaskPreview } from './taskStorage';
import { escapeHtml } from './game2048Project';

export function upgradeTaskRuntime(html: string): string {
  if (!isTaskPreview(html)) return html;
  return html.replace(/<script>\s*\(\(\) => \{\s*const CHANNEL = 'atoms-tasks-v1';[\s\S]*?<\/script>/, () => `<script>${runtime}</script>`);
}

export const TASK_INTENT = /待办|to[\s-]?do|任务清单|任务列表|task list|番茄|pomodoro|focusflow|敏捷看板|kanban/i;
export const PRIORITY_INTENT = /优先级|优先度|筛选|过滤|priorit|filter/i;
export const TIMER_INTENT = /番茄|pomodoro|focusflow|敏捷看板|kanban/i;

const OPTIONS = '<option value="high">高优先级</option><option value="medium" selected>中优先级</option><option value="low">低优先级</option>';

const TIMER = `<section class="timer" aria-label="番茄钟">
  <h2>番茄钟</h2>
  <div class="task-actions"><button data-minutes="25" aria-pressed="true">专注 25m</button><button data-minutes="5" aria-pressed="false">短休 5m</button><button data-minutes="15" aria-pressed="false">长休 15m</button></div>
  <div id="timer-display">25:00</div><div class="task-actions"><button id="timer-toggle">开始计时</button><button id="timer-reset">重置</button></div>
  <p>本次完成专注：<strong id="pomo-count">0</strong> 个</p>
</section>`;

const TIMER_SCRIPT = `(() => {
  let duration = 1500, remaining = duration, interval = null, deadline, completed = 0;
  const display = document.querySelector('#timer-display');
  const toggle = document.querySelector('#timer-toggle');
  function draw() { display.textContent = String(Math.floor(remaining / 60)).padStart(2, '0') + ':' + String(remaining % 60).padStart(2, '0'); }
  function stop() { clearInterval(interval); interval = null; }
  function reset() { stop(); remaining = duration; draw(); toggle.textContent = '开始计时'; }
  document.querySelectorAll('[data-minutes]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-minutes]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    duration = Number(button.dataset.minutes) * 60; reset();
  }));
  document.querySelector('#timer-reset').addEventListener('click', reset);
  toggle.addEventListener('click', () => {
    if (interval !== null) { stop(); toggle.textContent = '继续计时'; return; }
    deadline = Date.now() + remaining * 1000;
    toggle.textContent = '暂停';
    interval = setInterval(() => {
      remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); draw();
      if (remaining === 0) {
        if (duration === 1500) document.querySelector('#pomo-count').textContent = ++completed;
        reset();
      }
    }, 200);
  });
})();`;

export function buildTaskBoard(title: string, variant: 'A' | 'B', timer: boolean, priority: boolean): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="atoms-project" content="task-board">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="在这个工作区添加、完成并保存个人待办任务。">
  <style>
    *{box-sizing:border-box}body{color-scheme:dark;--bg:#121519;--surface:#1d232a;--text:#f5f7f9;--muted:#b4c0cb;--border:#515b66;--accent:#8cf2c7;--ink:#0d3225;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,sans-serif;margin:0}
    body[data-variant="B"]{color-scheme:light;--bg:#f2f7f6;--surface:#fff;--text:#18252c;--muted:#485b64;--border:#a4b2b5;--accent:#16634e;--ink:#fff}
    main{max-width:1000px;margin:auto;padding:clamp(12px,4vw,32px)}header{margin-bottom:16px}h1,h2,p{margin:0 0 6px}h1{font-size:clamp(1.45rem,5vw,2.1rem)}h2{font-size:1rem}header p,.task-empty{color:var(--muted)}
    fieldset,.filters,.task-actions{display:flex;flex-wrap:wrap;align-items:end;gap:8px}fieldset{padding:0;border:0;margin:0;min-width:0}.grow{flex:1 1 175px}label{display:grid;gap:4px;font-size:.85rem}
    input,select,button{font:inherit;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);padding:7px 10px;max-width:100%}button{cursor:pointer}button[type="submit"],button[aria-pressed="true"]{background:var(--accent);color:var(--ink);font-weight:650}
    .filters{margin:12px 0}.board{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,175px),1fr));gap:10px}.task-column,.timer{min-width:0;border:1px solid var(--border);border-radius:12px;padding:12px;background:var(--surface)}.task-card{border-top:1px solid var(--border);padding:9px 0;overflow-wrap:anywhere}.task-card select{margin-bottom:5px}.task-done{text-decoration:line-through;color:var(--muted)}.task-action{font-size:.85rem}
    #task-notice{font-size:.85rem;color:var(--muted);margin:8px 0}.timer{margin-bottom:16px}.timer p{margin-top:8px}#timer-display{font:700 2rem monospace;margin:10px 0}
  </style>
</head>
<body data-variant="${variant}" data-timer="${timer}" data-priority="${priority}">
  <main>
    <header><h1>${escapeHtml(title)}</h1><p>新增、完成和整理任务；数据保存在当前浏览器。</p></header>
    ${timer ? TIMER : ''}
    <form id="task-form">
      <fieldset disabled>
        <label class="grow">任务名称<input id="task-input" placeholder="输入待办事项" required maxlength="160"></label>
        ${priority ? `<label>新任务优先级<select id="task-priority">${OPTIONS}</select></label>` : ''}
        <button type="submit">新增任务</button>
      </fieldset>
    </form>
    ${priority ? `<div class="filters">
      <label>按优先级筛选<select id="priority-filter"><option value="all">全部优先级</option>${OPTIONS.replace(' selected', '')}</select></label>
      <label>按状态筛选<select id="status-filter"><option value="all">全部状态</option><option value="todo">待处理</option>${timer ? '<option value="doing">进行中</option>' : ''}<option value="done">已完成</option></select></label>
    </div>` : ''}
    <p id="task-notice" role="status"></p>
    <div id="kanban-board" class="board" aria-label="任务看板"></div>
  </main>
  <script>${runtime}</script>
  ${timer ? `<script>${TIMER_SCRIPT}</script>` : ''}
</body>
</html>`;
}
