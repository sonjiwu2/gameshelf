import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const envFile = new URL("../../.env", import.meta.url);
const local = existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")) : {};
process.env.API_BASE_URL ??= local.API_BASE_URL ?? "http://127.0.0.1:3001";
const editor = (process.env.EDITOR_URL ?? local.EDITOR_URL ?? "http://127.0.0.1:3002").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ["@gameshelf/contracts", "@gameshelf/ui"],
  env: { EDITOR_URL: editor },
  async redirects() {
    return [{ source: "/admin/:path*", destination: `${editor}/admin/:path*`, permanent: false }];
  },
};

export default config;
