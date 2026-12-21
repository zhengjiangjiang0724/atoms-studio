(() => {
  const CHANNEL = 'atoms-tasks-v1';
  const PRIORITIES = { high: '高', medium: '中', low: '低' };
  const COLUMNS = [
    { id: 'todo', label: '待处理', next: 'doing', action: '开始' },
    { id: 'doing', label: '进行中', next: 'done', action: '完成' },
    { id: 'done', label: '已完成', next: 'todo', action: '重开' },
  ];
  const board = document.querySelector('#kanban-board');
  const form = document.querySelector('#task-form');
  const title = document.querySelector('#task-input');
  const priority = document.querySelector('#task-priority');
  const filter = document.querySelector('#priority-filter');
  const statusFilter = document.querySelector('#status-filter');
  const notice = document.querySelector('#task-notice');
  const hasTimer = document.body.dataset.timer === 'true';
  const hasPriority = document.body.dataset.priority === 'true';
  const storageKey = 'atoms-task-board:v1:' + document.title.replace(/\s+/g, ' ').trim();
  let tasks = hasTimer ? [
    { id: 'sample-1', title: '完成核心架构设计与评审', status: 'done', priority: 'medium' },
    { id: 'sample-2', title: '联调多智能体代码流式渲染', status: 'doing', priority: 'high' },
    { id: 'sample-3', title: '验证响应式移动端布局细节', status: 'todo', priority: 'low' },
    { id: 'sample-4', title: '撰写技术取舍与路线图文档', status: 'todo', priority: 'medium' },
  ] : [];
  const initialTasks = tasks;
  let latestSave = 0;
  let latestSaveOk = true;
  let pendingSaves = 0;
  let requestId = 0;
  let ready = false;
  const embedded = window.parent !== window;
  const pending = new Map();

  function request(operation, value) {
    const id = ++requestId;
    const promise = new Promise(resolve => {
      const timer = setTimeout(() => {
        pending.delete(id);
        resolve({ ok: false });
      }, 2000);
      pending.set(id, data => { clearTimeout(timer); resolve(data); });
    });
    parent.postMessage({ channel: CHANNEL, operation, requestId: id, change: value, initialTasks }, '*');
    return promise;
  }

  if (embedded) {
    window.addEventListener('message', event => {
      const data = event.data;
      if (event.source !== parent || data?.channel !== CHANNEL || data.operation !== 'result') return;
      const receive = pending.get(data.requestId);
      if (!receive) return;
      pending.delete(data.requestId);
      receive(data);
    });
  }

  async function load() {
    try {
      const result = embedded ? await request('load') : { ok: true, tasks: JSON.parse(localStorage.getItem(storageKey)) };
      if (!result.ok) throw new Error('不可用');
      if (Array.isArray(result.tasks)) tasks = result.tasks;
    } catch {
      notice.textContent = '无法读取本地任务；本次更改可能无法保留。';
    } finally {
      ready = true;
      document.body.dataset.saveState = notice.textContent ? 'error' : 'idle';
      form.querySelector('fieldset').disabled = false;
      render();
    }
  }

  function applyChange(list, change) {
    if (change.kind === 'add') {
      if (list.length >= 500) throw new Error('任务数量已达上限');
      return [change.task, ...list];
    }
    if (change.kind === 'delete') return list.filter(task => task.id !== change.id);
    return list.map(task => task.id === change.id ? { ...task, [change.kind]: change.value } : task);
  }

  async function save(change) {
    const saveId = ++latestSave;
    pendingSaves++;
    document.body.dataset.saveState = 'saving';
    try {
      const result = embedded ? await request('mutate', change) : await navigator.locks.request(storageKey, () => {
        const current = JSON.parse(localStorage.getItem(storageKey)) ?? initialTasks;
        const next = applyChange(current, change);
        localStorage.setItem(storageKey, JSON.stringify(next));
        return { ok: true, tasks: next };
      });
      if (!result.ok || !Array.isArray(result.tasks)) throw new Error('不可用');
      if (latestSave === saveId) {
        latestSaveOk = true;
        notice.textContent = '';
        tasks = result.tasks;
        render();
      }
    } catch {
      if (latestSave === saveId) {
        latestSaveOk = false;
        notice.textContent = '无法保存到本地；刷新后可能丢失本次更改。';
      }
    } finally {
      pendingSaves--;
      if (pendingSaves === 0) {
        document.body.dataset.saveState = latestSaveOk ? 'saved' : 'error';
      }
    }
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, action) {
    const node = element('button', text, 'task-action');
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  function replaceTask(id, patch) {
    const change = !patch ? { kind: 'delete', id } : patch.priority
      ? { kind: 'priority', id, value: patch.priority } : { kind: 'status', id, value: patch.status };
    tasks = applyChange(tasks, change);
    void save(change);
    render();
  }

  function taskCard(task, column) {
    const card = element('article', '', 'task-card');
    card.append(element('p', task.title, task.status === 'done' ? 'task-done' : ''));
    if (hasPriority) {
      const chooser = element('select', '');
      chooser.setAttribute('aria-label', `${task.title}的优先级`);
      for (const [value, label] of Object.entries(PRIORITIES)) chooser.add(new Option(`${label}优先级`, value));
      chooser.value = task.priority;
      chooser.addEventListener('change', () => {
        const label = chooser.getAttribute('aria-label');
        replaceTask(task.id, { priority: chooser.value });
        const updated = [...board.querySelectorAll('select')].find(item => item.getAttribute('aria-label') === label);
        (updated || filter).focus();
      });
      card.append(chooser);
    }
    const actions = element('div', '', 'task-actions');
    if (!hasTimer && column.id !== 'done') {
      actions.append(button('完成', () => replaceTask(task.id, { status: 'done' })));
    } else {
      actions.append(button(column.action, () => replaceTask(task.id, { status: column.next })));
    }
    actions.append(button('删除', () => replaceTask(task.id, null)));
    card.append(actions);
    return card;
  }

  function render() {
    if (!ready) return;
    const visible = tasks.filter(task => (!hasPriority || filter.value === 'all' || task.priority === filter.value)
      && (!hasPriority || statusFilter.value === 'all' || task.status === statusFilter.value));
    const columns = hasTimer ? COLUMNS : COLUMNS.filter(col => col.id !== 'doing');
    board.replaceChildren(...columns
      .filter(col => !hasPriority || statusFilter.value === 'all' || col.id === statusFilter.value)
      .map(column => {
        const list = visible.filter(task => task.status === column.id);
        const section = element('section', '', 'task-column');
        section.append(element('h2', `${column.label} · ${list.length}`));
        if (!list.length) section.append(element('p', '没有匹配的任务', 'task-empty'));
        else for (const task of list) section.append(taskCard(task, column));
        return section;
      }));
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!ready || !title.value.trim()) return;
    if (tasks.length >= 500) {
      notice.textContent = '最多保存 500 条任务，请先删除不需要的任务。';
      return;
    }
    const id = (typeof crypto.randomUUID === 'function') ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2);
    const task = { id, title: title.value.trim(), status: 'todo', priority: hasPriority ? priority.value : 'medium' };
    const change = { kind: 'add', task };
    tasks = applyChange(tasks, change);
    title.value = '';
    if (hasPriority && filter.value !== 'all' && filter.value !== task.priority) filter.value = 'all';
    if (hasPriority && statusFilter.value !== 'all' && statusFilter.value !== 'todo') statusFilter.value = 'all';
    void save(change);
    render();
  });
  filter?.addEventListener('change', render);
  statusFilter?.addEventListener('change', render);
  void load();
})();
