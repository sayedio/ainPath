import { defineConfig, devices } from "@playwright/test";

const port = process.env.PORT ?? "3000";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env.CI,
  retries: 0,
  use: { baseURL, actionTimeout: 15_000, navigationTimeout: 20_000, trace: "retain-on-failure", locale: "bn-BD" },
  // Uses the Chrome already on the machine, so no browser download is needed.
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  // Tests never touch the hosted database: the server gets its own local file.
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: `npx next start -p ${port}`,
    url: `${baseURL}/demo`,
    env: { AINPATH_SQLITE_PATH: "test-results/e2e.sqlite" },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
