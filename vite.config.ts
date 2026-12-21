import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { buildSync } from 'esbuild';
import { fileURLToPath } from 'node:url';

const gameEntry = fileURLToPath(new URL('./src/game2048/main.jsx', import.meta.url));

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), {
    name: 'game2048-preview-bundle',
    resolveId(id) {
      if (id === 'virtual:game2048-bundle') return '\0' + id;
    },
    load(id) {
      if (id !== '\0virtual:game2048-bundle') return;
      const result = buildSync({
        entryPoints: [gameEntry], bundle: true, write: false, minify: true,
        format: 'iife', platform: 'browser', target: 'es2022', metafile: true,
        define: { 'process.env.NODE_ENV': '"production"' },
      });
      for (const path of Object.keys(result.metafile.inputs)) this.addWatchFile(path);
      const encoded = Buffer.from(result.outputFiles[0].contents).toString('base64');
      return `export default new TextDecoder().decode(Uint8Array.from(atob('${encoded}'), char => char.charCodeAt(0)));`;
    },
  }],
});
