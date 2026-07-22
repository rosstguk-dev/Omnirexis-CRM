"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { previewGatePassword } from "@/lib/config";
import {
  PREVIEW_GATE_COOKIE,
  createPreviewGateToken,
} from "@/lib/preview-gate";

export async function unlockPreviewGateAction(formData: FormData) {
  // Prefer POST /api/preview-unlock (relative redirects). Kept for compatibility.
  const { normalizeEnvSecret } = await import("@/lib/config");
  const expected = previewGatePassword();
  if (!expected) {
    redirect("/login");
  }

  const password = normalizeEnvSecret(String(formData.get("password") ?? "")) ?? "";
  if (!password || password !== expected) {
    return { error: "Incorrect preview password." };
  }

  const token = await createPreviewGateToken();
  const cookieStore = await cookies();
  cookieStore.set(PREVIEW_GATE_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.NODE_ENV === "production" ||
      process.env.VERCEL === "1" ||
      process.env.VERCEL === "true" ||
      Boolean(process.env.RAILWAY_ENVIRONMENT),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect("/login");
}
