import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  PREVIEW_GATE_COOKIE,
  verifyPreviewGateToken,
} from "@/lib/preview-gate";
import { redirectPublic } from "@/lib/redirect";

function previewGateRequired() {
  const raw = process.env.PREVIEW_GATE_PASSWORD;
  if (raw == null) return false;
  let v = String(raw).replace(/^\uFEFF/, "").trim();
  if (v.length >= 2) {
    const q = v[0];
    if ((q === '"' || q === "'") && v[v.length - 1] === q) {
      v = v.slice(1, -1).trim();
    }
  }
  return v.length > 0;
}

export function authRedirectPath(
  pathname: string,
  session: string | undefined,
) {
  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/preview-gate";

  if (!session && !isAuthPage) return "/login";
  if (session && (pathname === "/login" || pathname === "/register")) {
    return "/";
  }
  return null;
}

/**
 * Auth + optional preview gate.
 * Redirects use publicOrigin (NEXT_PUBLIC_APP_URL / x-forwarded-host), never 0.0.0.0.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/brand") ||
    pathname.startsWith("/icon") ||
    pathname.startsWith("/apple-") ||
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/api/preview-unlock") ||
    pathname.match(/\.(svg|png|jpg|jpeg|gif|webp|ico)$/)
  ) {
    return NextResponse.next();
  }

  if (previewGateRequired()) {
    const isGatePage = pathname === "/preview-gate";
    const token = request.cookies.get(PREVIEW_GATE_COOKIE)?.value;
    const unlocked = await verifyPreviewGateToken(token);

    if (!unlocked && !isGatePage) {
      return redirectPublic(request, "/preview-gate", 307);
    }

    if (unlocked && isGatePage) {
      return redirectPublic(request, "/login", 307);
    }
  }

  const session = request.cookies.get("omnirexis_crm_session")?.value;
  const authRedirect = authRedirectPath(pathname, session);
  if (authRedirect) {
    return redirectPublic(request, authRedirect, 307);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
