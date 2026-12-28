import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  timeout: 23000,
  workers: 1,
  use: { baseURL: "http://localhost:4190", channel: process.env.CI ? undefined : "chrome", headless: true },
  globalSetup: "./e2e/preview.ts",
  reporter: "list",
});
