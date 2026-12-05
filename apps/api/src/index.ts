import "./env.js";
import { PrismaClient } from "@prisma/client";
import { createApp } from "./app.js";

if (!process.env.DATABASE_URL || !process.env.EDITOR_TOKEN) {
  throw new Error("Set DATABASE_URL and EDITOR_TOKEN in the root .env");
}
const port = Number(process.env.API_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid API_PORT");
const db = new PrismaClient();
const server = createApp(db, process.env.EDITOR_TOKEN).listen(port, "127.0.0.1", () => {
  console.log(`GameShelf API listening on http://localhost:${port}`);
});
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {server.close(() => {void db.$disconnect().then(() => process.exit(0));});});
}
