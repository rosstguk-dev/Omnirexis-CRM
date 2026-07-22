/**
 * Simulates Railway volume behaviour locally:
 * start schema+seed on a temp path, write a lead, restart prisma, confirm row remains.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "omnirexis-crm-vol-"));
const sqlitePath = path.join(dir, "crm.db");
fs.closeSync(fs.openSync(sqlitePath, "a"));

function run(args: string[]) {
  const r = spawnSync("npx", args, {
    cwd: process.cwd(),
    env: {
      ...process.env,
      SQLITE_PATH: sqlitePath,
      DATABASE_URL: `file:${sqlitePath}`,
    },
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function client() {
  const adapter = new PrismaBetterSqlite3({ url: sqlitePath });
  return new PrismaClient({ adapter });
}

async function main() {
  console.log("[persist] volume dir", dir);
  run(["prisma", "db", "push", "--url", `file:${sqlitePath}`]);
  run(["tsx", "scripts/seed-if-empty.ts"]);

  let prisma = client();
  const before = await prisma.lead.count();
  const created = await prisma.lead.create({
    data: {
      organizationId: (await prisma.organization.findFirstOrThrow()).id,
      firstName: "Persist",
      lastName: "Test",
      email: "persist-test@example.com",
      status: "new",
      source: "Audit",
      score: 1,
    },
  });
  await prisma.$disconnect();

  // "Restart" — new client, same file
  prisma = client();
  const found = await prisma.lead.findUnique({ where: { id: created.id } });
  const after = await prisma.lead.count();
  await prisma.$disconnect();

  if (!found || after !== before + 1) {
    console.error("[persist] FAIL — data did not survive reconnect");
    process.exit(1);
  }

  // Second seed-if-empty must not wipe
  run(["tsx", "scripts/seed-if-empty.ts"]);
  prisma = client();
  const still = await prisma.lead.findUnique({ where: { id: created.id } });
  const users = await prisma.user.count();
  await prisma.$disconnect();

  if (!still || users < 1) {
    console.error("[persist] FAIL — seed-if-empty damaged data");
    process.exit(1);
  }

  console.log("[persist] OK — row survived restart; seed-if-empty did not wipe.");
  console.log(`[persist] leads=${after} users=${users} id=${created.id}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
