import fs from "node:fs";
import path from "node:path";
import { chromium, defineConfig } from "@playwright/test";

function resolveChromiumExecutable(): string | undefined {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const defaultPath = chromium.executablePath();
  if (defaultPath && fs.existsSync(defaultPath)) {
    return defaultPath;
  }
  const cacheDir = path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
  if (cacheDir && fs.existsSync(cacheDir)) {
    for (const entry of fs.readdirSync(cacheDir)) {
      if (entry.startsWith("chromium_headless_shell-")) {
        const candidate = path.join(
          cacheDir,
          entry,
          "chrome-headless-shell-win64",
          "chrome-headless-shell.exe",
        );
        if (fs.existsSync(candidate)) return candidate;
      }
      if (entry.startsWith("chromium-")) {
        const candidate = path.join(cacheDir, entry, "chrome-win64", "chrome.exe");
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return undefined;
}

const executablePath = resolveChromiumExecutable();

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 120_000,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3100",
    headless: true,
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
    },
  },
  webServer: process.env.PW_SKIP_WEBSERVER
    ? undefined
    : {
        command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3100",
        url: "http://127.0.0.1:3100/robots.txt",
        reuseExistingServer: false,
        timeout: 90_000,
      },
});
