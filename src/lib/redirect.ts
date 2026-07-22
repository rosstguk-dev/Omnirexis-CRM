import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** True if host is a bind/listen address that must never appear in browser URLs. */
export function isInternalHost(host: string | null | undefined): boolean {
  if (!host) return true;
  const h = host.split(",")[0]?.trim().toLowerCase() ?? "";
  // strip port for hostname checks
  const hostname = h.startsWith("[")
    ? h.slice(1, h.indexOf("]"))
    : h.split(":")[0] ?? "";
  return (
    hostname === "0.0.0.0" ||
    hostname === "127.0.0.1" ||
    hostname === "localhost" ||
    hostname === "::" ||
    hostname === "::1"
  );
}

/**
 * Absolute public origin for browser-facing redirects.
 * Order:
 * 1. NEXT_PUBLIC_APP_URL / APP_URL (Railway env)
 * 2. x-forwarded-host + x-forwarded-proto (Railway proxy)
 * 3. Host header when not 0.0.0.0 / localhost bind
 * 4. RAILWAY_PUBLIC_DOMAIN
 * 5. Local dev fallback
 *
 * Never uses 0.0.0.0 or the listen port alone.
 */
export function publicOrigin(request: Request): string {
  const explicit =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    "";
  if (explicit) {
    try {
      const u = new URL(explicit);
      if (!isInternalHost(u.hostname)) return u.origin;
    } catch {
      /* ignore invalid env */
    }
  }

  const xfHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const xfProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  if (xfHost && !isInternalHost(xfHost)) {
    return `${xfProto}://${xfHost}`;
  }

  const host = request.headers.get("host")?.split(",")[0]?.trim();
  if (host && !isInternalHost(host)) {
    const isLocal =
      host.includes("localhost") || host.startsWith("127.0.0.1");
    const proto = isLocal ? "http" : xfProto || "https";
    return `${proto}://${host}`;
  }

  if (process.env.RAILWAY_PUBLIC_DOMAIN?.trim()) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN.trim()}`;
  }

  // Local development default only
  return "http://localhost:3001";
}

/**
 * Redirect that is safe for browsers behind Railway.
 * Prefer path-only Location for Route Handlers (relative).
 * For Proxy/Middleware, Next requires an absolute URL — use publicOrigin.
 */
export function redirectRelative(
  pathWithOptionalQuery: string,
  status: 302 | 303 | 307 = 303,
): NextResponse {
  if (!pathWithOptionalQuery.startsWith("/")) {
    throw new Error("redirectRelative requires a path starting with /");
  }

  // Avoid NextResponse.redirect() — it rejects relative Location paths.
  return new NextResponse(null, {
    status,
    headers: { Location: pathWithOptionalQuery },
  });
}

/** Absolute redirect using public host (for Next.js proxy/middleware). */
export function redirectPublic(
  request: NextRequest | Request,
  pathWithOptionalQuery: string,
  status: 302 | 303 | 307 = 307,
): NextResponse {
  if (!pathWithOptionalQuery.startsWith("/")) {
    throw new Error("redirectPublic requires a path starting with /");
  }
  const origin = publicOrigin(request);
  return NextResponse.redirect(new URL(pathWithOptionalQuery, origin), status);
}
