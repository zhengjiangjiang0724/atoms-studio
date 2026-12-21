import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test, expect } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';

async function createProject(page, prompt) {
  await page.goto('/');
  await page.getByPlaceholder(/用日常语言/).fill(prompt);
  await page.getByRole('button', { name: '发送需求启动智能体团队' }).click();
  await expect(page).toHaveURL(/#\/project\//);
  return page.frameLocator('iframe');
}

async function addTask(frame, title, priority) {
  await frame.getByLabel('任务名称').fill(title);
  if (priority) await frame.getByLabel('新任务优先级').selectOption(priority);
  await frame.getByRole('button', { name: '新增任务' }).click();
  return frame.locator('article').filter({ hasText: title });
}

test('2048 可操控并导出可独立构建的 React 多文件项目', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0; });
  const game = await createProject(page, '创建 React 2048 游戏，交付多文件源码');
  await expect(game.locator('.cell:not([data-tile="0"])')).toHaveCount(2);
  await game.getByRole('region', { name: '2048 棋盘' }).press('ArrowLeft');
  await expect(game.locator('#score')).toHaveText('4');
  await game.getByRole('button', { name: '撤销一步' }).click();
  await expect(game.locator('#score')).toHaveText('0');
  await game.getByRole('button', { name: '向右移动' }).click();
  await expect(game.locator('#score')).toHaveText('4');
  await game.getByRole('button', { name: '重新开局' }).click();
  await expect(game.locator('#score')).toHaveText('0');
  await page.getByRole('button', { name: 'Code', exact: true }).click();
  await expect(page.getByLabel('React 源码（只读）')).toHaveValue(/function Game/);
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: /下载 React/ }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.zip$/);
  const archive = unzipSync(new Uint8Array(await readFile(await download.path())));
  expect(Object.keys(archive).sort()).toEqual(['README.md', 'index.html', 'package.json', 'src/Game.jsx', 'src/game.js', 'src/main.jsx', 'src/styles.css']);
  expect(strFromU8(archive['index.html'])).toContain('./src/main.jsx');
  const directory = await mkdtemp(join(tmpdir(), 'atoms-2048-'));
  try {
    for (const [name, bytes] of Object.entries(archive)) {
      const path = join(directory, name);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes);
    }
    execFileSync('npm', ['install', '--prefer-offline', '--no-audit', '--no-fund'], { cwd: directory, stdio: 'pipe' });
    execFileSync('npm', ['run', 'build'], { cwd: directory, stdio: 'pipe' });
    expect(await readFile(join(directory, 'dist/index.html'), 'utf8')).toContain('assets/index-');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('待办刷新与重开后保留，跟进可编辑优先级并组合筛选', async ({ page, context }) => {
  const board = await createProject(page, '创建一个简单的待办应用，可以新增、完成和删除');
  const old = await addTask(board, '待办：验收持久化');
  await old.getByRole('button', { name: '完成' }).click();
  await expect(board.getByRole('heading', { name: '已完成 · 1' })).toBeVisible();
  await expect(board.locator('body')).toHaveAttribute('data-save-state', 'saved');
  await page.getByTitle('刷新预览沙箱').click();
  await expect(old).toBeVisible();
  await page.reload();
  await expect(old).toBeVisible();
  await expect(board.getByRole('heading', { name: '已完成 · 1' })).toBeVisible();

  const input = page.getByPlaceholder(/输入增量修改指令/);
  await input.fill('新增高、中、低三个优先级，并按优先级和完成状态筛选');
  await input.press('Enter');
  const filter = board.getByLabel('按优先级筛选');
  const status = board.getByLabel('按状态筛选');
  await expect(filter).toBeVisible();
  await expect(old.getByRole('combobox')).toHaveValue('medium');
  const urgent = await addTask(board, '准备发布', 'high');
  await filter.selectOption('high');
  await expect(urgent).toBeVisible();
  await expect(old).toHaveCount(0);
  await status.selectOption('done');
  await expect(urgent).toHaveCount(0);
  await filter.selectOption('medium');
  await expect(old).toBeVisible();
  await old.getByRole('combobox').selectOption('low');
  await expect(old).toHaveCount(0);
  await expect(board.locator('body')).toHaveAttribute('data-save-state', 'saved');

  const projectUrl = page.url();
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto(projectUrl + '?view=preview');
  const full = reopened.frameLocator('iframe');
  const restored = full.locator('article').filter({ hasText: '待办：验收持久化' });
  await expect(restored.getByRole('combobox')).toHaveValue('low');
  await expect(full.getByRole('heading', { name: '已完成 · 1' })).toBeVisible();
  await restored.getByRole('button', { name: '删除' }).click();
  await full.locator('article').filter({ hasText: '准备发布' }).getByRole('button', { name: '删除' }).click();
  await expect(full.locator('article')).toHaveCount(0);
  await expect(full.locator('body')).toHaveAttribute('data-save-state', 'saved');
  await reopened.reload();
  await expect(full.locator('article')).toHaveCount(0);
});

test('双标签页的新增和字段更新不会覆盖其他变更或恢复已删除的任务', async ({ page, context }) => {
  const first = await createProject(page, '创建支持优先级筛选的待办应用');
  const saved = (frame) => expect(frame.locator('body')).toHaveAttribute('data-save-state', 'saved');
  const shared = await addTask(first, '共同任务', 'medium');
  await saved(first);
  const other = await context.newPage();
  await other.goto(page.url() + '?view=preview');
  const second = other.frameLocator('iframe');
  const fromSecond = second.locator('article').filter({ hasText: '共同任务' });
  await expect(fromSecond).toBeVisible();
  await shared.getByRole('button', { name: '完成' }).click();
  await saved(first);
  await fromSecond.getByRole('combobox').selectOption('high');
  await saved(second);
  await expect(second.getByRole('heading', { name: '已完成 · 1' })).toBeVisible();
  await Promise.all([addTask(first, '甲标签页任务'), addTask(second, '乙标签页任务')]);
  await Promise.all([saved(first), saved(second)]);
  await other.reload();
  await expect(second.getByText('甲标签页任务', { exact: true })).toBeVisible();
  await expect(second.getByText('乙标签页任务', { exact: true })).toBeVisible();
  await expect(fromSecond.getByRole('combobox')).toHaveValue('high');
  await fromSecond.getByRole('button', { name: '删除' }).click();
  await saved(second);
  await addTask(first, '甲页再次保存');
  await saved(first);
  await other.reload();
  await expect(second.getByText('甲页再次保存', { exact: true })).toBeVisible();
  await expect(fromSecond).toHaveCount(0);
});
