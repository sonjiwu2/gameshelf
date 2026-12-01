import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

const rootEnv = fileURLToPath(new URL("../../.env", import.meta.url));
if (existsSync(rootEnv)) loadEnvFile(rootEnv);
const apiBase = (process.env.API_BASE_URL ?? "http://127.0.0.1:3001").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ["@gameshelf/contracts"],
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiBase}/api/:path*` }];
  },
};

export default config;
