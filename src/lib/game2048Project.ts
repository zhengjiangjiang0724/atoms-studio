import { strToU8, zipSync } from 'fflate';
import gamePayload from '../game2048/preview-payload.txt?raw';
import entry from '../game2048/main.jsx?raw';
import game from '../game2048/Game.jsx?raw';
import rules from '../game2048/game.js?raw';
import styles from '../game2048/styles.css?raw';

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
}

export function isReact2048(html: string | null): boolean {
  return !!html?.includes('<meta name="atoms-project" content="react-2048">');
}

export function isLegacy2048(html: string | null): boolean {
  return !!html && /2048/.test(html) && /function slideRow\(/.test(html) && /id="grid"/.test(html);
}

export function buildReact2048(title: string, variant: 'A' | 'B'): string {
  const gameBundle = new TextDecoder().decode(Uint8Array.from(atob(gamePayload), char => char.charCodeAt(0)));
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="atoms-project" content="react-2048">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="使用键盘或屏幕按钮合并方块的 React 2048 游戏。">
  <style data-atoms-game>${styles}</style>
</head>
<body data-variant="${variant}">
  <div id="root"></div>
  <script data-atoms-game>${gameBundle.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>`;
}

export function gameProjectFiles(html: string): Record<string, string> {
  const preview = isReact2048(html) ? html : buildReact2048('Neon 2048', 'A');
  const indexHtml = preview
    .replace(/<style data-atoms-game>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="./src/styles.css">')
    .replace(/<script data-atoms-game>[\s\S]*?<\/script>/, '<script type="module" src="./src/main.jsx"></script>');
  return {
    'index.html': indexHtml,
    'package.json': JSON.stringify({
      name: 'neon-2048', private: true, version: '1.0.0', type: 'module',
      scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
      dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
      devDependencies: { vite: '^6.2.0' },
    }, null, 2) + '\n',
    'src/main.jsx': entry,
    'src/Game.jsx': game,
    'src/game.js': rules,
    'src/styles.css': styles,
    'README.md': '# React 2048\n\n使用 Node.js 22，解压后运行 `npm install` 和 `npm run dev`。生产构建：`npm run build`（输出 `dist/`）。\n\n方向键或屏幕按钮移动；相同方块合并时累加分数。支持撤销一步、重新开局，本次会话内记录最高分。\n',
  };
}

export function zipGameProject(html: string): Uint8Array<ArrayBuffer> {
  const files = Object.fromEntries(Object.entries(gameProjectFiles(html)).map(([name, source]) => [name, strToU8(source)]));
  return new Uint8Array(zipSync(files));
}
