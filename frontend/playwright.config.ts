import { defineConfig } from "@playwright/test";

export default defineConfig({
  testIgnore: "**/_shot.spec.ts",
  testDir: "./tests",
  timeout: 60000,
  use: {
    baseURL: process.env.AEGIS_LOCAL_URL ?? "http://localhost:5173",
    channel: process.env.AEGIS_CHROME === "1" ? "chrome" : undefined,
    launchOptions: { args: process.env.AEGIS_NO_GPU === "1" ? ["--disable-webgl"] : [] },
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
});
