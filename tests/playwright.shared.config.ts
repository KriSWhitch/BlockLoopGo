import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "shared-playfield.spec.ts",
  use: { baseURL: "http://127.0.0.1:3121" },
  webServer: {
    command: "npx next dev tests\\fixtures\\shared-app --hostname 127.0.0.1 --port 3121",
    url: "http://127.0.0.1:3121/shared-consumer",
    cwd: "..",
    timeout: 120000,
  },
});
