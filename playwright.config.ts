import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  timeout: 60_000,
  use: {
    baseURL,
    video: "on",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    // FRAMEDESK_TEST_SEED boots the in-process jsonbin stand-in with a
    // deterministic seed, and PORT keeps server-side urql fetches pointed at
    // this dev server. reuseExistingServer stays false: a fresh process means
    // a fresh stand-in record, so every run starts from the same
    // reproducible state.
    command:
      "FRAMEDESK_TEST_SEED=1 PORT=3100 npx next dev --port 3100 --hostname 127.0.0.1",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
