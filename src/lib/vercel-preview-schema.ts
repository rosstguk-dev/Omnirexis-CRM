import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const MIGRATION_ID = "20260722000000_init";
const MIGRATION_RECORD_TABLE = "_VercelPreviewSchemaMigration";

export const VERCEL_PREVIEW_MIGRATION_PATH =
  "prisma/migrations/20260722000000_init/migration.sql";

const EXPECTED_TABLES = [
  "Activity",
  "AuditLog",
  "Automation",
  "Communication",
  "Company",
  "Contact",
  "CustomField",
  "DashboardLayout",
  "Deal",
  "DealContact",
  "Document",
  "Lead",
  "Meeting",
  "MeetingAttendee",
  "Note",
  "Notification",
  "Organization",
  "Pipeline",
  "Session",
  "Stage",
  "Tag",
  "TagOnCompany",
  "TagOnContact",
  "TagOnLead",
  "Task",
  "User",
  "Webhook",
] as const;

export class VercelPreviewSchemaInitializationError extends Error {
  constructor() {
    super("Vercel Preview database schema initialization failed.");
    this.name = "VercelPreviewSchemaInitializationError";
  }
}

type InitializeOptions = {
  migrationSql?: string;
  reportDiagnostic?: (diagnostic: VercelPreviewSchemaDiagnostic) => void;
};

export type VercelPreviewSchemaDiagnostic = {
  operation: string;
  errorClass: string;
  errorCode: string;
};

function migrationAssetPath() {
  const runtimeRoot = process.env.LAMBDA_TASK_ROOT?.trim() || process.cwd();
  return path.join(runtimeRoot, VERCEL_PREVIEW_MIGRATION_PATH);
}

function safeDiagnostic(
  operation: string,
  error: unknown,
): VercelPreviewSchemaDiagnostic {
  const candidate = error as { name?: unknown; code?: unknown } | null;
  const errorClass =
    typeof candidate?.name === "string" &&
    /^[A-Za-z][A-Za-z0-9_]*$/.test(candidate.name)
      ? candidate.name
      : "UnknownError";
  const rawCode = candidate?.code;
  const errorCode =
    (typeof rawCode === "string" || typeof rawCode === "number") &&
    /^[A-Z0-9_]+$/.test(String(rawCode))
      ? String(rawCode)
      : "UNKNOWN";

  return { operation, errorClass, errorCode };
}

function reportSafeDiagnostic(diagnostic: VercelPreviewSchemaDiagnostic) {
  console.error("[vercel-preview-schema] initialization failed", diagnostic);
}

function existingTableNames(database: Database.Database) {
  const rows = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all() as { name: string }[];
  return new Set(rows.map((row) => row.name));
}

function missingExpectedTables(database: Database.Database) {
  const existing = existingTableNames(database);
  return EXPECTED_TABLES.filter((table) => !existing.has(table));
}

/**
 * Apply the checked-in empty-database schema to a Vercel Preview SQLite file.
 *
 * BEGIN IMMEDIATE serializes competing initializers for the same /tmp file.
 * The migration and marker write share one transaction, so failures roll back.
 * Existing complete schemas are marked without being reset or seeded.
 */
export function initializeVercelPreviewSchema(
  filePath: string,
  options: InitializeOptions = {},
) {
  let database: Database.Database | undefined;
  let operation = "read_migration_asset";

  try {
    const migrationSql =
      options.migrationSql ??
      fs.readFileSync(migrationAssetPath(), "utf8");

    operation = "open_database";
    database = new Database(filePath);
    operation = "configure_database";
    database.pragma("busy_timeout = 10000");
    database.pragma("foreign_keys = ON");
    operation = "begin_transaction";
    database.exec("BEGIN IMMEDIATE");

    operation = "create_migration_marker";
    database.exec(`
      CREATE TABLE IF NOT EXISTS "${MIGRATION_RECORD_TABLE}" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "appliedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    operation = "read_migration_marker";
    const applied = database
      .prepare(
        `SELECT 1 FROM "${MIGRATION_RECORD_TABLE}" WHERE "id" = ? LIMIT 1`,
      )
      .get(MIGRATION_ID);

    if (!applied) {
      operation = "inspect_schema";
      const missingBefore = missingExpectedTables(database);

      if (missingBefore.length === EXPECTED_TABLES.length) {
        operation = "apply_migration";
        database.exec(migrationSql);
      } else if (missingBefore.length > 0) {
        throw new Error("Preview database contains a partial schema.");
      }

      operation = "verify_schema";
      if (missingExpectedTables(database).length > 0) {
        throw new Error("Preview database schema verification failed.");
      }

      operation = "record_migration";
      database
        .prepare(
          `INSERT INTO "${MIGRATION_RECORD_TABLE}" ("id") VALUES (?)`,
        )
        .run(MIGRATION_ID);
    } else if (missingExpectedTables(database).length > 0) {
      throw new Error("Preview database schema marker is inconsistent.");
    }

    operation = "commit_transaction";
    database.exec("COMMIT");
  } catch (error) {
    if (database?.inTransaction) {
      try {
        database.exec("ROLLBACK");
      } catch {
        // Preserve the sanitized initialization error below.
      }
    }
    (options.reportDiagnostic ?? reportSafeDiagnostic)(
      safeDiagnostic(operation, error),
    );
    throw new VercelPreviewSchemaInitializationError();
  } finally {
    database?.close();
  }
}
