import fs from "node:fs";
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
};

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

  try {
    const migrationSql =
      options.migrationSql ??
      fs.readFileSync(
        "prisma/migrations/20260722000000_init/migration.sql",
        "utf8",
      );

    database = new Database(filePath);
    database.pragma("busy_timeout = 10000");
    database.pragma("foreign_keys = ON");
    database.exec("BEGIN IMMEDIATE");

    database.exec(`
      CREATE TABLE IF NOT EXISTS "${MIGRATION_RECORD_TABLE}" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "appliedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const applied = database
      .prepare(
        `SELECT 1 FROM "${MIGRATION_RECORD_TABLE}" WHERE "id" = ? LIMIT 1`,
      )
      .get(MIGRATION_ID);

    if (!applied) {
      const missingBefore = missingExpectedTables(database);

      if (missingBefore.length === EXPECTED_TABLES.length) {
        database.exec(migrationSql);
      } else if (missingBefore.length > 0) {
        throw new Error("Preview database contains a partial schema.");
      }

      if (missingExpectedTables(database).length > 0) {
        throw new Error("Preview database schema verification failed.");
      }

      database
        .prepare(
          `INSERT INTO "${MIGRATION_RECORD_TABLE}" ("id") VALUES (?)`,
        )
        .run(MIGRATION_ID);
    } else if (missingExpectedTables(database).length > 0) {
      throw new Error("Preview database schema marker is inconsistent.");
    }

    database.exec("COMMIT");
  } catch {
    if (database?.inTransaction) {
      try {
        database.exec("ROLLBACK");
      } catch {
        // Preserve the sanitized initialization error below.
      }
    }
    throw new VercelPreviewSchemaInitializationError();
  } finally {
    database?.close();
  }
}
