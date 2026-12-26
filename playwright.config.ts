import { defineConfig, devices } from "@playwright/test";

// Not 3000, so the tests can run while the app itself is open there.
const port = Number(process.env.PORT ?? 3471);
const ai = port + 1;
const outside = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = outside || `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  // Per port, so two halves (--shard=1/2 and 2/2) can run side by side.
  outputDir: `test-results/${port}`,
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  retries: 0,
  use: { baseURL, actionTimeout: 15_000, navigationTimeout: 20_000, trace: process.env.TRACE ? "retain-on-failure" : "off", screenshot: "only-on-failure", locale: "bn-BD" },
  // Uses the Chrome already on the machine, so no browser download is needed.
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  // Tests never touch the hosted database or the real AI: the server gets its own local file and a stand-in.
  webServer: outside ? undefined : [
    { command: `node e2e/ai-stand-in.mjs ${ai}`, url: `http://localhost:${ai}`, reuseExistingServer: false },
    {
      command: `npx next start -p ${port}`,
      url: `${baseURL}/demo`,
      env: {
        AINPATH_SQLITE_PATH: `test-results/e2e-${port}.sqlite`,
        GROQ_API_KEY: "stand-in",
        GROQ_BASE_URL: `http://localhost:${ai}`,
        GEMINI_API_KEY: "stand-in",
        GEMINI_MODEL: "",
        GEMINI_BASE_URL: `http://localhost:${ai}`,
        AINPATH_DEMO_CLOUD: "0",
        // No language files, as in a hall without internet: reading without AI has to fail politely.
        TESSERACT_LANG_PATH: "/no/such/folder",
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
