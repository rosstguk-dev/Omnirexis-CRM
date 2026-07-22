import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import test from "node:test";
import Database from "better-sqlite3";
import { VERCEL_PREVIEW_MIGRATION_SQL } from "../src/lib/vercel-preview-migration-sql";
import {
  initializeVercelPreviewSchema,
  VercelPreviewSchemaInitializationError,
} from "../src/lib/vercel-preview-schema";

const VERCEL_PREVIEW_MIGRATION_PATH =
  "prisma/migrations/20260722000000_init/migration.sql";

function temporaryDatabasePath() {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "omnirexis-vercel-schema-test-"),
  );
  return path.join(directory, "preview.db");
}

function tableNames(database: Database.Database) {
  const rows = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all() as { name: string }[];
  return new Set(rows.map((row) => row.name));
}

function initializeInSeparateProcess(databasePath: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [
        "--import",
        "tsx",
        "tests/helpers/initialize-vercel-preview-schema.ts",
        databasePath,
      ],
      {
        cwd: process.cwd(),
        stdio: ["ignore", "ignore", "pipe"],
      },
    );
    let standardError = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      standardError += chunk;
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`initializer process failed (${code}): ${standardError}`));
    });
  });
}

function queryThroughVercelPreviewRuntime(temporaryDirectory: string) {
  return new Promise<void>((resolve, reject) => {
    const environment = {
      ...process.env,
      TMPDIR: temporaryDirectory,
      TMP: temporaryDirectory,
      TEMP: temporaryDirectory,
      VERCEL: "1",
      VERCEL_ENV: "preview",
    };
    delete environment.SQLITE_PATH;
    delete environment.DATABASE_URL;
    delete environment.RAILWAY_ENVIRONMENT;
    delete environment.RAILWAY_PROJECT_ID;
    delete environment.RAILWAY_SERVICE_ID;
    delete environment.LAMBDA_TASK_ROOT;

    const child = spawn(
      process.execPath,
      [
        "--import",
        "tsx",
        "tests/helpers/query-empty-vercel-preview.ts",
        temporaryDirectory,
      ],
      {
        cwd: process.cwd(),
        env: environment,
        stdio: ["ignore", "ignore", "pipe"],
      },
    );
    let standardError = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      standardError += chunk;
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Preview query process failed (${code}): ${standardError}`));
    });
  });
}

test("initializes a completely empty Vercel Preview database without seed data", () => {
  const databasePath = temporaryDatabasePath();

  initializeVercelPreviewSchema(databasePath);

  const database = new Database(databasePath, { readonly: true });
  try {
    const tables = tableNames(database);
    assert.equal(tables.has("Organization"), true);
    assert.equal(tables.has("User"), true);
    assert.equal(tables.has("Webhook"), true);
    assert.deepEqual(
      database.prepare('SELECT COUNT(*) AS count FROM "User"').get(),
      { count: 0 },
    );
    assert.deepEqual(
      database.prepare('SELECT COUNT(*) AS count FROM "Organization"').get(),
      { count: 0 },
    );
  } finally {
    database.close();
  }
});

test("keeps the bundled migration synchronized with the checked-in SQL", () => {
  assert.equal(
    VERCEL_PREVIEW_MIGRATION_SQL,
    fs.readFileSync(VERCEL_PREVIEW_MIGRATION_PATH, "utf8"),
  );
});

test("initializes before the first Prisma query without a working-directory asset", async () => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "omnirexis-vercel-runtime-test-"),
  );

  await queryThroughVercelPreviewRuntime(temporaryDirectory);

  const database = new Database(
    path.join(temporaryDirectory, "omnirexis-crm-preview.db"),
    { readonly: true },
  );
  try {
    assert.equal(tableNames(database).has("User"), true);
    assert.deepEqual(
      database.prepare('SELECT COUNT(*) AS count FROM "User"').get(),
      { count: 0 },
    );
  } finally {
    database.close();
  }
});

test("leaves an already initialized database and its records unchanged", () => {
  const databasePath = temporaryDatabasePath();
  const migrationSql = fs.readFileSync(VERCEL_PREVIEW_MIGRATION_PATH, "utf8");
  const database = new Database(databasePath);
  database.exec(migrationSql);
  database
    .prepare(
      'INSERT INTO "Organization" ("id", "name", "updatedAt") VALUES (?, ?, ?)',
    )
    .run(
      "existing-preview-record",
      "Example Existing Record",
      new Date(0).toISOString(),
    );
  database.close();

  initializeVercelPreviewSchema(databasePath);
  initializeVercelPreviewSchema(databasePath);

  const verified = new Database(databasePath, { readonly: true });
  try {
    assert.deepEqual(
      verified
        .prepare('SELECT COUNT(*) AS count FROM "Organization"')
        .get(),
      { count: 1 },
    );
    assert.deepEqual(
      verified
        .prepare(
          'SELECT COUNT(*) AS count FROM "_VercelPreviewSchemaMigration"',
        )
        .get(),
      { count: 1 },
    );
  } finally {
    verified.close();
  }
});

test("serializes simultaneous initialization attempts", async () => {
  const databasePath = temporaryDatabasePath();

  await Promise.all([
    initializeInSeparateProcess(databasePath),
    initializeInSeparateProcess(databasePath),
  ]);

  const database = new Database(databasePath, { readonly: true });
  try {
    assert.equal(tableNames(database).has("User"), true);
    assert.deepEqual(
      database
        .prepare(
          'SELECT COUNT(*) AS count FROM "_VercelPreviewSchemaMigration"',
        )
        .get(),
      { count: 1 },
    );
  } finally {
    database.close();
  }
});

test("rolls back failures and exposes only a sanitized error", () => {
  const databasePath = temporaryDatabasePath();
  const privateMarker = "PRIVATE_VALUE_MUST_NOT_APPEAR";
  const diagnostics: {
    operation: string;
    errorClass: string;
    errorCode: string;
  }[] = [];

  assert.throws(
    () =>
      initializeVercelPreviewSchema(databasePath, {
        migrationSql: `CREATE TABLE should_roll_back (id TEXT); INVALID ${privateMarker};`,
        reportDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
      }),
    (error: unknown) => {
      assert.equal(error instanceof VercelPreviewSchemaInitializationError, true);
      const message = error instanceof Error ? error.message : String(error);
      assert.equal(message.includes(privateMarker), false);
      return true;
    },
  );

  assert.deepEqual(diagnostics, [
    {
      operation: "apply_migration",
      errorClass: "SqliteError",
      errorCode: "SQLITE_ERROR",
    },
  ]);

  const database = new Database(databasePath, { readonly: true });
  try {
    const tables = tableNames(database);
    assert.equal(tables.has("should_roll_back"), false);
    assert.equal(tables.has("_VercelPreviewSchemaMigration"), false);
    assert.equal(tables.has("User"), false);
  } finally {
    database.close();
  }
});
