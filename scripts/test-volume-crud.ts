/**
 * CRUD + restart persistence test against SQLITE_PATH volume file.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, spawnSync } from "node:child_process";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "omnirexis-vol-"));
const sqlitePath = path.join(dataDir, "crm.db");
const env: NodeJS.ProcessEnv = {
  ...process.env,
  SQLITE_PATH: sqlitePath,
  DATABASE_URL: `file:${sqlitePath}`,
  PORT: "3011",
  HOSTNAME: "127.0.0.1",
  SEED_IF_EMPTY: "true",
  NODE_ENV: "production",
};

function client() {
  return new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: sqlitePath }),
  });
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitHealth(port: string, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (res.ok) return true;
    } catch {
      /* retry */
    }
    await sleep(500);
  }
  return false;
}

async function main() {
  console.log("[vol-test] data", dataDir);

  // Boot 1
  const child1 = spawn("npx", ["tsx", "scripts/start-server.ts"], {
    cwd: process.cwd(),
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (!(await waitHealth("3011"))) {
    child1.kill("SIGTERM");
    throw new Error("start:prod boot1 health failed");
  }

  let prisma = client();
  const org = await prisma.organization.findFirstOrThrow();
  const lead = await prisma.lead.create({
    data: {
      organizationId: org.id,
      firstName: "Vol",
      lastName: "Persist",
      status: "new",
      score: 9,
      source: "VolumeTest",
    },
  });
  const company = await prisma.company.create({
    data: {
      organizationId: org.id,
      name: "Volume Test Co",
      industry: "Testing",
    },
  });
  await prisma.lead.update({
    where: { id: lead.id },
    data: { companyName: "Volume Test Co", companyId: company.id },
  });
  await prisma.$disconnect();
  console.log("[vol-test] created lead", lead.id);

  child1.kill("SIGTERM");
  await sleep(1500);

  // Boot 2 — same volume file
  const child2 = spawn("npx", ["tsx", "scripts/start-server.ts"], {
    cwd: process.cwd(),
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (!(await waitHealth("3011"))) {
    child2.kill("SIGTERM");
    throw new Error("start:prod boot2 health failed");
  }

  prisma = client();
  const foundLead = await prisma.lead.findUnique({ where: { id: lead.id } });
  const foundCo = await prisma.company.findUnique({ where: { id: company.id } });
  const users = await prisma.user.count();
  await prisma.$disconnect();

  const dbHealth = await fetch("http://127.0.0.1:3011/api/health/db").then((r) =>
    r.json(),
  );
  console.log("[vol-test] health/db", dbHealth);

  child2.kill("SIGTERM");

  if (!foundLead || !foundCo || users < 1) {
    console.error("[vol-test] FAIL", { foundLead, foundCo, users });
    process.exit(1);
  }

  // seed-if-empty must not wipe
  const seed = spawnSync("npx", ["tsx", "scripts/seed-if-empty.ts"], {
    cwd: process.cwd(),
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (seed.status !== 0) process.exit(seed.status ?? 1);

  prisma = client();
  const still = await prisma.lead.findUnique({ where: { id: lead.id } });
  await prisma.$disconnect();
  if (!still) {
    console.error("[vol-test] FAIL seed wiped data");
    process.exit(1);
  }

  console.log("[vol-test] OK persistence + no wipe on restart/seed-if-empty");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
