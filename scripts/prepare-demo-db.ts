/**
 * Build-time: create a seeded demo SQLite file for isolated Vercel preview.
 * Writes only to prisma/demo.db inside this project.
 * Does not touch production databases or external services.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const demoDb = path.join(root, "prisma", "demo.db");
const demoJournal = `${demoDb}-journal`;

// Clean previous demo DB so seed is fresh
for (const file of [demoDb, demoJournal]) {
  if (fs.existsSync(file)) fs.unlinkSync(file);
}

// Prisma 7 expects the SQLite file to exist before schema push on some hosts.
fs.closeSync(fs.openSync(demoDb, "a"));

const env = {
  ...process.env,
  DATABASE_URL: "file:./prisma/demo.db",
};

function run(cmd: string, args: string[]) {
  const result = spawnSync(cmd, args, {
    cwd: root,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log("[db:demo] Generating Prisma client…");
run("npx", ["prisma", "generate"]);

console.log("[db:demo] Pushing schema to prisma/demo.db…");
run("npx", ["prisma", "db", "push", "--force-reset", "--accept-data-loss"]);

console.log("[db:demo] Seeding demo data…");
run("npx", ["tsx", "prisma/seed.ts"]);

if (!fs.existsSync(demoDb)) {
  console.error("[db:demo] Failed: prisma/demo.db was not created.");
  process.exit(1);
}

const size = fs.statSync(demoDb).size;
console.log(`[db:demo] Ready: prisma/demo.db (${size} bytes)`);
console.log("[db:demo] Isolated preview data only — no external systems.");
