import { NextResponse } from "next/server";
import {
  normalizeEnvSecret,
  previewGatePassword,
} from "@/lib/config";
import {
  PREVIEW_GATE_COOKIE,
  createPreviewGateToken,
} from "@/lib/preview-gate";
import { redirectRelative } from "@/lib/redirect";

/**
 * Unlock the shared preview gate via a normal form POST.
 * Redirects are always relative so the browser stays on the public Railway host
 * (never 0.0.0.0 / internal PORT).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const expected = previewGatePassword();

  // Gate not configured — relative redirect to CRM login
  if (!expected) {
    return redirectRelative("/login", 303);
  }

  let submitted = "";
  try {
    const form = await request.formData();
    // Trim user input safely; do not log
    submitted = normalizeEnvSecret(String(form.get("password") ?? "")) ?? "";
  } catch {
    return redirectRelative("/preview-gate?error=invalid", 303);
  }

  if (!submitted || submitted !== expected) {
    return redirectRelative("/preview-gate?error=denied", 303);
  }

  const token = await createPreviewGateToken();
  if (!token) {
    // Env disappeared between checks — treat as misconfiguration, not success
    return redirectRelative("/preview-gate?error=invalid", 303);
  }

  const res = redirectRelative("/login", 303);

  // HTTPS on Railway; secure cookies in production / when forwarded proto is https
  const xfProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const secure =
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.RAILWAY_ENVIRONMENT) ||
    process.env.VERCEL === "1" ||
    process.env.VERCEL === "true" ||
    xfProto === "https";

  res.cookies.set(PREVIEW_GATE_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}

/** Disallow GET — avoid accidental unlock or noisy 405 pages */
export async function GET() {
  return redirectRelative("/preview-gate", 303);
}
