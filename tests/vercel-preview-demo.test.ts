import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import {
  isVercelPreviewDemoSession,
  vercelPreviewDemoSessionToken,
} from "../src/lib/auth";
import {
  ensureVercelPreviewDemoAccount,
  getVercelPreviewDemoUser,
} from "../src/lib/vercel-preview-demo";
import { initializeVercelPreviewSchema } from "../src/lib/vercel-preview-schema";
import { authRedirectPath } from "../src/proxy";

const PREVIEW_ENVIRONMENT = {
  VERCEL: "1",
  VERCEL_ENV: "preview",
} as NodeJS.ProcessEnv;

function createEmptyDatabase() {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "omnirexis-preview-demo-test-"),
  );
  const databasePath = path.join(directory, "preview.db");
  initializeVercelPreviewSchema(databasePath);
  const adapter = new PrismaBetterSqlite3({ url: databasePath });
  return new PrismaClient({ adapter });
}

test("keeps the first demo login valid across isolated Preview databases", async () => {
  const loginDatabase = createEmptyDatabase();
  const protectedRouteDatabase = createEmptyDatabase();
  try {
    const login = await ensureVercelPreviewDemoAccount(
      loginDatabase,
      PREVIEW_ENVIRONMENT,
    );
    const token = vercelPreviewDemoSessionToken(PREVIEW_ENVIRONMENT);

    assert.equal(login.status, "ready");
    assert.equal(isVercelPreviewDemoSession(token ?? undefined, PREVIEW_ENVIRONMENT), true);
    assert.equal(authRedirectPath("/login", token ?? undefined), "/");
    assert.equal(authRedirectPath("/", token ?? undefined), null);
    assert.equal(await protectedRouteDatabase.session.count(), 0);

    const user = await getVercelPreviewDemoUser(
      protectedRouteDatabase,
      PREVIEW_ENVIRONMENT,
    );
    assert.equal(user?.email, "demo.owner@example.com");
    assert.equal(user?.organization.demoMode, true);
    assert.equal(
      JSON.parse(user?.organization.onboarding ?? "{}").completed,
      true,
    );
    assert.equal(await protectedRouteDatabase.session.count(), 0);
  } finally {
    await loginDatabase.$disconnect();
    await protectedRouteDatabase.$disconnect();
  }
});

test("repeat Preview demo logins use the same stable session marker", () => {
  const first = vercelPreviewDemoSessionToken(PREVIEW_ENVIRONMENT);
  const second = vercelPreviewDemoSessionToken(PREVIEW_ENVIRONMENT);
  assert.equal(first, second);
  assert.equal(isVercelPreviewDemoSession(first ?? undefined, PREVIEW_ENVIRONMENT), true);
});

test("Preview demo session handling is disabled outside Preview", () => {
  const nonPreview = { VERCEL: "1", VERCEL_ENV: "production" } as NodeJS.ProcessEnv;
  assert.equal(vercelPreviewDemoSessionToken(nonPreview), null);
  assert.equal(
    isVercelPreviewDemoSession(
      vercelPreviewDemoSessionToken(PREVIEW_ENVIRONMENT) ?? undefined,
      nonPreview,
    ),
    false,
  );
});

test("creates only the minimum fictional account in an empty Preview database", async () => {
  const database = createEmptyDatabase();
  try {
    const result = await ensureVercelPreviewDemoAccount(
      database,
      PREVIEW_ENVIRONMENT,
    );
    assert.equal(result.status, "ready");
    assert.deepEqual(
      await Promise.all([
        database.organization.count(),
        database.user.count(),
        database.lead.count(),
        database.contact.count(),
        database.deal.count(),
        database.communication.count(),
        database.document.count(),
      ]),
      [1, 1, 0, 0, 0, 0, 0],
    );
    const user = await database.user.findUniqueOrThrow({
      where: { email: "demo.owner@example.com" },
      include: { organization: true },
    });
    assert.equal(user.organization.demoMode, true);
    assert.equal(user.organization.website, "https://example.com");
  } finally {
    await database.$disconnect();
  }
});

test("reuses an existing fictional demo user", async () => {
  const database = createEmptyDatabase();
  try {
    const first = await ensureVercelPreviewDemoAccount(
      database,
      PREVIEW_ENVIRONMENT,
    );
    const second = await ensureVercelPreviewDemoAccount(
      database,
      PREVIEW_ENVIRONMENT,
    );
    assert.equal(first.status, "ready");
    assert.equal(second.status, "ready");
    assert.equal(
      first.status === "ready" && second.status === "ready"
        ? first.userId === second.userId
        : false,
      true,
    );
    assert.equal(await database.organization.count(), 1);
    assert.equal(await database.user.count(), 1);
  } finally {
    await database.$disconnect();
  }
});

test("concurrent demo-mode requests converge on one account", async () => {
  const database = createEmptyDatabase();
  try {
    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        ensureVercelPreviewDemoAccount(database, PREVIEW_ENVIRONMENT),
      ),
    );
    assert.equal(results.every((result) => result.status === "ready"), true);
    assert.equal(await database.organization.count(), 1);
    assert.equal(await database.user.count(), 1);
  } finally {
    await database.$disconnect();
  }
});

test("does not create an account outside Vercel Preview", async () => {
  const database = createEmptyDatabase();
  try {
    const result = await ensureVercelPreviewDemoAccount(database, {});
    assert.deepEqual(result, { status: "unavailable" });
    assert.equal(await database.organization.count(), 0);
    assert.equal(await database.user.count(), 0);
  } finally {
    await database.$disconnect();
  }
});
