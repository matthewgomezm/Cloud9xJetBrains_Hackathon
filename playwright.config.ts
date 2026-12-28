import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  // Try again on GitHub only, where slow machines can cause a one-off failure.
  retries: process.env.CI ? 1 : 0,
  // Long enough for GitHub's slow machines. Tests still finish in seconds on a normal computer.
  timeout: 120_000,
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 1280, height: 720 },
    trace: 'retain-on-failure',
    // Set TEST_BROWSER to use a Chromium browser you already have, such as Brave.
    launchOptions: { executablePath: process.env.TEST_BROWSER || undefined },
  },
  webServer: {
    command: 'npm run dev -- --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
})
