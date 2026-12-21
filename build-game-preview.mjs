import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const entry = new URL('./src/game2048/main.jsx', import.meta.url);
const output = new URL('./src/game2048/preview-payload.txt', import.meta.url);
const { outputFiles: [bundle] } = await build({
  entryPoints: [fileURLToPath(entry)],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"' },
});

// 作为不透明数据交给 Vite，避免 React 内部模块名进入开发服务器的导入分析。
await writeFile(output, Buffer.from(bundle.contents).toString('base64'));
