import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { PrismaClient } from "@/generated/prisma/client";

const DEMO_EMAIL = "demo.owner@example.com";
const DEMO_ORGANIZATION_ID = "vercel-preview-example-workspace";

export type PreviewDemoAccountResult =
  | { status: "ready"; userId: string }
  | { status: "unavailable" };

export function isVercelPreview(environment: NodeJS.ProcessEnv) {
  return (
    (environment.VERCEL === "1" || environment.VERCEL === "true") &&
    environment.VERCEL_ENV === "preview"
  );
}

export async function getVercelPreviewDemoUser(
  database: PrismaClient,
  environment: NodeJS.ProcessEnv = process.env,
) {
  if (!isVercelPreview(environment)) return null;

  const result = await ensureVercelPreviewDemoAccount(database, environment);
  if (result.status !== "ready") return null;

  return database.user.findUnique({
    where: { id: result.userId },
    include: { organization: true },
  });
}

/**
 * Ensure only the minimum fictional account needed by the explicit demo action.
 * Native upserts make concurrent Preview requests converge on one organization
 * and one user. No customer or pipeline data is created.
 */
export async function ensureVercelPreviewDemoAccount(
  database: PrismaClient,
  environment: NodeJS.ProcessEnv = process.env,
): Promise<PreviewDemoAccountResult> {
  const existing = await database.user.findUnique({
    where: { email: DEMO_EMAIL },
    select: { id: true },
  });
  if (existing) return { status: "ready", userId: existing.id };
  if (!isVercelPreview(environment)) return { status: "unavailable" };

  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);

  const organization = await database.organization.upsert({
    where: { id: DEMO_ORGANIZATION_ID },
    create: {
      id: DEMO_ORGANIZATION_ID,
      name: "Example Preview Workspace",
      website: "https://example.com",
      industry: "Fictional demonstration workspace",
      demoMode: true,
      onboarding: JSON.stringify({ step: 8, completed: true }),
    },
    update: {},
    select: { id: true },
  });

  const user = await database.user.upsert({
    where: { email: DEMO_EMAIL },
    create: {
      organizationId: organization.id,
      email: DEMO_EMAIL,
      name: "Demo Owner",
      title: "Fictional Preview Owner",
      role: "owner",
      passwordHash,
    },
    update: {},
    select: { id: true },
  });

  return { status: "ready", userId: user.id };
}
