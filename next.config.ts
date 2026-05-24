import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const configDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Monorepo / parent lockfile: trace files from the app root (P5-DEP-07).
  outputFileTracingRoot: configDir,
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core"],
};

export default nextConfig;
