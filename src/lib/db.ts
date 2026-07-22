import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import {
  isRailwayRuntime,
  isVercelRuntime,
  RAILWAY_DEFAULT_SQLITE_PATH,
} from "@/lib/config";
import { initializeVercelPreviewSchema } from "@/lib/vercel-preview-schema";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const VERCEL_PREVIEW_SQLITE_PATH = path.join(
  os.tmpdir(),
  "omnirexis-crm-preview.db",
);

/**
 * Resolve absolute SQLite filesystem path for better-sqlite3 / Prisma.
 *
 * Priority:
 * 1. SQLITE_PATH (absolute or relative file path, no file: prefix required)
 * 2. DATABASE_URL file:… form
 * 3. Railway default volume file /app/data/crm.db
 * 4. Vercel ephemeral /tmp database created from the schema at runtime
 * 5. Local prisma/dev.db
 */
export function resolveSqlitePath(): string {
  if (process.env.SQLITE_PATH?.trim()) {
    return resolveMaybeRelative(process.env.SQLITE_PATH.trim());
  }

  if (process.env.DATABASE_URL?.trim()) {
    const raw = process.env.DATABASE_URL.trim();
    if (raw.startsWith("file:")) {
      return resolveMaybeRelative(raw.replace(/^file:/, ""));
    }
  }

  if (isRailwayRuntime()) {
    return RAILWAY_DEFAULT_SQLITE_PATH;
  }

  // Vercel path is ephemeral and starts without packaged customer/demo data.
  if (isVercelRuntime()) {
    return VERCEL_PREVIEW_SQLITE_PATH;
  }

  return path.join(
    /* turbopackIgnore: true */ process.cwd(),
    "prisma",
    "dev.db",
  );
}

function resolveMaybeRelative(filePath: string): string {
  if (path.isAbsolute(filePath)) return filePath;
  return path.join(/* turbopackIgnore: true */ process.cwd(), filePath);
}

/** Ensure parent directory exists (e.g. /app/data on Railway volume). */
export function ensureSqliteParentDir(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function createPrismaClient() {
  const filePath = resolveSqlitePath();
  try {
    ensureSqliteParentDir(filePath);
  } catch (error) {
    console.error(
      "[omnirexis-crm] Cannot create SQLite directory:",
      path.dirname(filePath),
      error,
    );
    throw error;
  }

  const isVercelPreviewDatabase =
    isVercelRuntime() &&
    process.env.VERCEL_ENV === "preview" &&
    filePath === VERCEL_PREVIEW_SQLITE_PATH;

  if (isVercelPreviewDatabase) {
    initializeVercelPreviewSchema(filePath);
  }

  const adapter = new PrismaBetterSqlite3({ url: filePath });
  return new PrismaClient({ adapter });
}

function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrisma();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
