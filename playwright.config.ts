import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

/** Bulut ortamında hazır Chromium; Windows'ta `npx playwright install chromium` ile kurulan tarayıcı kullanılır. */
const chromiumPath = process.env.PW_CHROMIUM ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: chromiumPath ? { executablePath: chromiumPath } : {},
  },
  webServer: { command: 'npm run build && npm run preview -- --port 4173', port: 4173, reuseExistingServer: true, timeout: 180_000 },
});
