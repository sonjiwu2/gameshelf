import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";

const port = process.env.POSTGRES_PORT || "5432";
if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  throw new Error("POSTGRES_PORT must be a valid local port");
}
const password = randomBytes(24).toString("hex");
const database = new URL("postgresql://gameshelf@127.0.0.1/gameshelf?schema=public");
database.port = port;
database.password = password;
const values = {
  DATABASE_URL: database.toString(),
  EDITOR_TOKEN: randomBytes(32).toString("hex"),
  API_PORT: "3001",
  API_BASE_URL: "http://127.0.0.1:3001",
  PUBLIC_SITE_URL: "http://127.0.0.1:3000",
  EDITOR_URL: "http://127.0.0.1:3002",
  POSTGRES_USER: "gameshelf",
  POSTGRES_DB: "gameshelf",
  POSTGRES_PASSWORD: password,
  POSTGRES_PORT: port,
};
try {
  await writeFile(new URL("../../../.env", import.meta.url),
    Object.entries(values).map(([key, value]) => `${key}=${value}`).join("\n") + "\n",
    { flag: "wx", mode: 0o600 });
  console.log("Created root .env with local database settings and a random editor key.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("Root .env already exists; kept its current values.");
}
