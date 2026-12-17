import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 90000,
  expect: { timeout: 8000 },
  use: {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1280, height: 900 },
  },
});
