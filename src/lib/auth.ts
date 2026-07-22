import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import {
  getVercelPreviewDemoUser,
  isVercelPreview,
} from "@/lib/vercel-preview-demo";

const SESSION_COOKIE = "omnirexis_crm_session";
const VERCEL_PREVIEW_DEMO_SESSION = "vercel-preview-demo-v1";
const SESSION_DAYS = 14;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function vercelPreviewDemoSessionToken(
  environment: NodeJS.ProcessEnv = process.env,
) {
  return isVercelPreview(environment) ? VERCEL_PREVIEW_DEMO_SESSION : null;
}

export function isVercelPreviewDemoSession(
  token: string | undefined,
  environment: NodeJS.ProcessEnv = process.env,
) {
  return token === vercelPreviewDemoSessionToken(environment);
}

function sessionCookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure:
      process.env.NODE_ENV === "production" ||
      process.env.VERCEL === "1" ||
      process.env.VERCEL === "true" ||
      Boolean(process.env.RAILWAY_ENVIRONMENT),
    path: "/",
    expires,
  };
}

export async function createSession(userId: string) {
  const raw = randomBytes(32).toString("hex");
  const token = hashToken(raw);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_DAYS);

  await prisma.session.create({
    data: { userId, token, expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, raw, sessionCookieOptions(expiresAt));

  return raw;
}

/**
 * Preview demo access is intentionally stateless because Vercel serverless
 * functions do not share their ephemeral /tmp SQLite files. The demo action is
 * already public and this marker can only resolve the fictional Preview user.
 */
export async function createVercelPreviewDemoSession() {
  const token = vercelPreviewDemoSessionToken();
  if (!token) return false;

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_DAYS);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
  return true;
}

export async function destroySession() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (raw && !isVercelPreviewDemoSession(raw)) {
    await prisma.session.deleteMany({ where: { token: hashToken(raw) } });
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return null;

  if (isVercelPreviewDemoSession(raw)) {
    return getVercelPreviewDemoUser(prisma);
  }

  const session = await prisma.session.findUnique({
    where: { token: hashToken(raw) },
    include: {
      user: {
        include: { organization: true },
      },
    },
  });

  if (!session || session.expiresAt < new Date() || !session.user.active) {
    return null;
  }

  return session.user;
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export function canWrite(role: string) {
  return !["viewer"].includes(role);
}

export function canAdmin(role: string) {
  return ["owner", "administrator"].includes(role);
}
