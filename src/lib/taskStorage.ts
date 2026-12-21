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

export function handleTaskStorageMessage(event: MessageEvent, frame: Window | null | undefined, projectId: string): boolean {
  if (!frame || event.source !== frame || event.origin !== 'null' || event.data?.channel !== TASK_STORAGE_CHANNEL) return false;
  const { operation, requestId, tasks } = event.data;
  if ((operation !== 'load' && operation !== 'save') || !Number.isSafeInteger(requestId)) return false;
  let result: TaskRecord[] | null = null;
  let ok = true;
  try {
    const key = taskStorageKey(projectId);
    if (operation === 'load') {
      result = loadTasks(window.localStorage, key);
    } else {
      const valid = normalizeTasks(tasks);
      if (!valid) throw new Error('无效的任务列表');
      window.localStorage.setItem(key, JSON.stringify(valid));
    }
  } catch {
    ok = false;
  }
  frame.postMessage({ channel: TASK_STORAGE_CHANNEL, operation: 'result', requestId, ok, tasks: result }, '*');
  return true;
}
