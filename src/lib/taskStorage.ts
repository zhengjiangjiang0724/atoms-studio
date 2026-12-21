export const PRIORITIES = ['high', 'medium', 'low'] as const;
const STATUSES = ['todo', 'doing', 'done'] as const;
export const TASK_STORAGE_CHANNEL = 'atoms-tasks-v1';
const MAX_TASKS = 500;

export interface TaskRecord {
  id: string | number;
  title: string;
  status: (typeof STATUSES)[number];
  priority: (typeof PRIORITIES)[number];
}

export function normalizeTasks(value: unknown): TaskRecord[] | null {
  if (!Array.isArray(value) || value.length > MAX_TASKS) return null;
  const ids = new Set<string>();
  const tasks: TaskRecord[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' ||
        !((typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 80) || Number.isSafeInteger(item.id)) ||
        typeof item.title !== 'string' || !item.title.trim() || item.title.length > 160 ||
        !STATUSES.includes(item.status) || ids.has(String(item.id))) return null;
    ids.add(String(item.id));
    tasks.push({ id: item.id, title: item.title, status: item.status, priority: PRIORITIES.includes(item.priority) ? item.priority : 'medium' });
  }
  return tasks;
}

export function taskStorageKey(projectId: string): string {
  return `atoms-studio:tasks:v1:${projectId}`;
}

export function loadTasks(storage: Pick<Storage, 'getItem'>, key: string): TaskRecord[] | null {
  const raw = storage.getItem(key);
  return raw === null ? null : normalizeTasks(JSON.parse(raw));
}

export function isTaskPreview(html: string | null): boolean {
  return !!html?.includes('<meta name="atoms-project" content="task-board">');
}

function applyChange(current: TaskRecord[], change: unknown): TaskRecord[] {
  if (!change || typeof change !== 'object') throw new Error('任务变更无效');
  const data = change as Record<string, unknown>;
  if (data.kind === 'add') {
    const added = normalizeTasks([data.task]);
    if (!added || current.some(task => String(task.id) === String(added[0].id)) || current.length >= MAX_TASKS) throw new Error('无法新增任务');
    return [...added, ...current];
  }
  if (typeof data.id !== 'string' && !Number.isSafeInteger(data.id)) throw new Error('任务编号无效');
  if (data.kind === 'delete') return current.filter(task => task.id !== data.id);
  if (data.kind === 'status' && STATUSES.includes(data.value as TaskRecord['status'])) {
    return current.map(task => task.id === data.id ? { ...task, status: data.value as TaskRecord['status'] } : task);
  }
  if (data.kind === 'priority' && PRIORITIES.includes(data.value as TaskRecord['priority'])) {
    return current.map(task => task.id === data.id ? { ...task, priority: data.value as TaskRecord['priority'] } : task);
  }
  throw new Error('不支持的任务变更');
}

export async function handleTaskStorageMessage(event: MessageEvent, frame: Window | null | undefined, projectId: string): Promise<void> {
  if (!frame || event.source !== frame || event.origin !== 'null' || event.data?.channel !== TASK_STORAGE_CHANNEL) return;
  const { operation, requestId, change, initialTasks } = event.data;
  if ((operation !== 'load' && operation !== 'mutate') || !Number.isSafeInteger(requestId)) return;
  let result: TaskRecord[] | null = null;
  let ok = true;
  try {
    const key = taskStorageKey(projectId);
    if (operation === 'load') {
      result = loadTasks(window.localStorage, key);
    } else {
      result = await navigator.locks.request(key, () => {
        const existing = loadTasks(window.localStorage, key);
        const initial = normalizeTasks(initialTasks);
        if (existing === null && initial === null) throw new Error('初始任务无效');
        const next = applyChange(existing ?? initial!, change);
        window.localStorage.setItem(key, JSON.stringify(next));
        return next;
      });
    }
  } catch {
    ok = false;
  }
  frame.postMessage({ channel: TASK_STORAGE_CHANNEL, operation: 'result', requestId, ok, tasks: result }, '*');
}
