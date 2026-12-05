import { readFileSync, existsSync } from "node:fs";
import { parseEnv } from "node:util";

const envFile = new URL("../../.env", import.meta.url);
const local = existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")) : {};
const api = (process.env.API_BASE_URL ?? local.API_BASE_URL ?? "http://127.0.0.1:3001").replace(/\/$/, "");
const publicSite = (process.env.PUBLIC_SITE_URL ?? local.PUBLIC_SITE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
export default {
  experimental: { cpus: 1 },
  transpilePackages: ["@gameshelf/contracts", "@gameshelf/ui"],
  env: { PUBLIC_SITE_URL: publicSite },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${api}/api/:path*` },
      { source: "/uploads/:file", destination: `${api}/uploads/:file` },
      { source: "/images/games/:file", destination: `${publicSite}/images/games/:file` },
    ];
  },
};
