/**
 * Seed demo data only when the target SQLite database has zero users.
 * Safe for Railway restarts — never wipes existing hosted data.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

function resolveSqlitePath(): string {
  if (process.env.SQLITE_PATH?.trim()) {
    const p = process.env.SQLITE_PATH.trim();
    return path.isAbsolute(p) ? p : path.join(process.cwd(), p);
  }
  if (process.env.DATABASE_URL?.startsWith("file:")) {
    const p = process.env.DATABASE_URL.replace(/^file:/, "");
    return path.isAbsolute(p) ? p : path.join(process.cwd(), p);
  }
  return path.join(process.cwd(), "prisma", "dev.db");
}

async function main() {
  const filePath = resolveSqlitePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  const adapter = new PrismaBetterSqlite3({ url: filePath });
  const prisma = new PrismaClient({ adapter });

  try {
    const users = await prisma.user.count();
    if (users > 0) {
      console.log(`[seed-if-empty] ${users} users present — skip seed.`);
      return;
    }
  } catch {
    console.log("[seed-if-empty] Could not count users — will attempt seed.");
  } finally {
    await prisma.$disconnect();
  }

  console.log("[seed-if-empty] Empty database — running demo seed…");
  const result = spawnSync("npx", ["tsx", "prisma/seed.ts"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      SQLITE_PATH: filePath,
      DATABASE_URL: `file:${filePath}`,
    },
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
