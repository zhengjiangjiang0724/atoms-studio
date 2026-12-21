import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  workers: 1,
  timeout: 60_000,
  projects: [
    { name: '开发预览', use: { baseURL: 'http://127.0.0.1:4175' } },
    { name: '生产预览', use: { baseURL: 'http://127.0.0.1:4176' } },
  ],
  webServer: [
    { command: 'npm run dev -- --host 127.0.0.1 --port 4175 --strictPort', url: 'http://127.0.0.1:4175' },
    { command: 'npm run preview -- --host 127.0.0.1 --port 4176 --strictPort', url: 'http://127.0.0.1:4176' },
  ],
});
