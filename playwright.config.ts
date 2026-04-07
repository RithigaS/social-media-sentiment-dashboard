import { defineConfig, devices } from "@playwright/test";
import os from "node:os";
import path from "node:path";

const port = 3000;
const baseURL = `http://127.0.0.1:${port}`;
const outputDir = path.join(os.tmpdir(), "socialmedia-playwright-results");

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  outputDir,
  expect: {
    timeout: 15_000
  },
  use: {
    baseURL,
    trace: "on-first-retry"
  },
  webServer: {
    command: "npm run dev",
    url: baseURL,
    timeout: 120_000,
    reuseExistingServer: true
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ]
});
