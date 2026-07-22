import "dotenv/config";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

function resolveSqlitePath() {
  if (process.env.SQLITE_PATH?.trim()) {
    const p = process.env.SQLITE_PATH.trim();
    return path.isAbsolute(p) ? p : path.join(process.cwd(), p);
  }
  const raw = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  const relative = raw.startsWith("file:") ? raw.replace(/^file:/, "") : raw;
  return path.isAbsolute(relative)
    ? relative
    : path.join(process.cwd(), relative);
}

async function main() {
  const filePath = resolveSqlitePath();
  const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: filePath }),
  });
  const user = await prisma.user.findUnique({
    where: { email: "demo.owner@example.com" },
  });
  if (!user) throw new Error("no user");
  const rawTok = randomBytes(32).toString("hex");
  const token = createHash("sha256").update(rawTok).digest("hex");
  const expiresAt = new Date(Date.now() + 14 * 864e5);
  await prisma.session.create({
    data: { userId: user.id, token, expiresAt },
  });
  process.stdout.write(rawTok);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
