/**
 * Production start entry for Railway (and local `npm run start:prod` tests).
 *
 * - Binds to 0.0.0.0 and process.env.PORT (Railway) or 3001 locally
 * - Ensures SQLite parent directory exists on the volume
 * - Applies schema with prisma db push WITHOUT force-reset (never wipes volume data)
 * - Seeds demo data only when the database has no users (first boot)
 *
 * Does not touch external Omnirexis systems.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function log(msg: string) {
  console.log(`[start] ${msg}`);
}

function fail(msg: string, err?: unknown): never {
  console.error(`[start] FATAL: ${msg}`);
  if (err) console.error(err);
  process.exit(1);
}

function resolveSqlitePath(): string {
  if (process.env.SQLITE_PATH?.trim()) {
    const p = process.env.SQLITE_PATH.trim();
    return path.isAbsolute(p) ? p : path.join(root, p);
  }
  if (process.env.DATABASE_URL?.startsWith("file:")) {
    const p = process.env.DATABASE_URL.replace(/^file:/, "");
    return path.isAbsolute(p) ? p : path.join(root, p);
  }
  if (
    process.env.RAILWAY_ENVIRONMENT ||
    process.env.RAILWAY_PROJECT_ID ||
    process.env.RAILWAY_SERVICE_ID
  ) {
    return "/app/data/crm.db";
  }
  return path.join(root, "prisma", "dev.db");
}

function toDatabaseUrl(filePath: string) {
  return `file:${filePath}`;
}

function run(cmd: string, args: string[], env: NodeJS.ProcessEnv) {
  const result = spawnSync(cmd, args, {
    cwd: root,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    fail(`Command failed: ${cmd} ${args.join(" ")}`, result.error);
  }
}

async function main() {
  const port = process.env.PORT || "3001";
  const hostname = process.env.HOSTNAME || "0.0.0.0";
  const sqlitePath = resolveSqlitePath();
  const databaseUrl = toDatabaseUrl(sqlitePath);
  const parent = path.dirname(sqlitePath);
  const dbExisted = fs.existsSync(sqlitePath);

  log(`Node ${process.version}`);
  log(`SQLite path: ${sqlitePath}`);
  log(`DB existed before start: ${dbExisted}`);
  log(`Listen: ${hostname}:${port}`);

  try {
    fs.mkdirSync(parent, { recursive: true });
    // Prisma 7 expects the SQLite file to exist before schema push on some hosts.
    fs.closeSync(fs.openSync(sqlitePath, "a"));
    // Write probe to confirm volume is writable
    const probe = path.join(parent, ".write-test");
    fs.writeFileSync(probe, String(Date.now()));
    fs.unlinkSync(probe);
    log(`Volume writable: ${parent}`);
  } catch (error) {
    fail(
      `SQLite directory is not writable: ${parent}. Mount a Railway volume at /app/data (or set SQLITE_PATH).`,
      error,
    );
  }

  const env = {
    ...process.env,
    DATABASE_URL: databaseUrl,
    SQLITE_PATH: sqlitePath,
    PORT: port,
    HOSTNAME: hostname,
  };

  // Schema sync — never force-reset (preserves hosted data across deploys)
  log("Applying Prisma schema (db push, no reset)…");
  run(
    "npx",
    ["prisma", "db", "push", "--url", databaseUrl],
    env,
  );

  // Seed only when empty (never wipes existing volume data)
  if (process.env.SEED_IF_EMPTY !== "false") {
    log("Conditional seed (first boot only)…");
    run("npx", ["tsx", "scripts/seed-if-empty.ts"], env);
  } else {
    log("SEED_IF_EMPTY=false — skip seed.");
  }

  log("Starting Next.js…");
  const child = spawn(
    "npx",
    ["next", "start", "--hostname", hostname, "--port", port],
    {
      cwd: root,
      env,
      stdio: "inherit",
      shell: process.platform === "win32",
    },
  );

  child.on("exit", (code) => {
    process.exit(code ?? 1);
  });

  process.on("SIGTERM", () => child.kill("SIGTERM"));
  process.on("SIGINT", () => child.kill("SIGINT"));
}

main().catch((error) => fail("Startup failed", error));
