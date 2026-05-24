import { execSync } from "node:child_process";

if (process.env.VERCEL === "1") {
  console.log("[postinstall] Skipping Playwright Chromium on Vercel (uses @sparticuz/chromium).");
  process.exit(0);
}

console.log("[postinstall] Installing Playwright Chromium for local PDF export…");
execSync("npx playwright install chromium", { stdio: "inherit" });
