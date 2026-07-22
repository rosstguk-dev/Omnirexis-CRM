/**
 * Runtime configuration for local + isolated hosted previews.
 * Never points at production Omnirexis systems or the website deployment.
 */

export function isVercelRuntime() {
  return process.env.VERCEL === "1" || process.env.VERCEL === "true";
}

/** Railway sets RAILWAY_ENVIRONMENT / RAILWAY_PROJECT_ID on its services. */
export function isRailwayRuntime() {
  return Boolean(
    process.env.RAILWAY_ENVIRONMENT ||
      process.env.RAILWAY_PROJECT_ID ||
      process.env.RAILWAY_SERVICE_ID,
  );
}

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

/** Public site URL for metadata (hosted or local). */
export function appUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }
  if (isRailwayRuntime() && process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  }
  if (isVercelRuntime() && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3001";
}

/**
 * Public registration is disabled on hosted production by default.
 * Local dev can enable with ALLOW_REGISTRATION=true.
 */
export function allowRegistration() {
  if (process.env.ALLOW_REGISTRATION === "true") return true;
  if (process.env.ALLOW_REGISTRATION === "false") return false;
  // Safe default: only local non-hosted development
  return !isVercelRuntime() && !isRailwayRuntime() && !isProduction();
}

/**
 * Normalize secrets from env UIs (trim, strip BOM / accidental wrapping quotes).
 * Never log the returned value.
 */
export function normalizeEnvSecret(
  value: string | undefined | null,
): string | null {
  if (value == null) return null;
  let v = String(value).replace(/^\uFEFF/, "").trim();
  if (v.length >= 2) {
    const q = v[0];
    if ((q === '"' || q === "'") && v[v.length - 1] === q) {
      v = v.slice(1, -1).trim();
    }
  }
  return v.length > 0 ? v : null;
}

/**
 * Optional shared preview password (read at runtime from process.env).
 * Not inlined at build time — always process.env.PREVIEW_GATE_PASSWORD.
 */
export function previewGatePassword() {
  return normalizeEnvSecret(process.env.PREVIEW_GATE_PASSWORD);
}

export function previewGateEnabled() {
  return Boolean(previewGatePassword());
}

/**
 * Default SQLite file locations:
 * - Local: ./prisma/dev.db
 * - Railway volume: /app/data/crm.db (override with SQLITE_PATH / DATABASE_URL)
 * - Vercel (legacy path, not recommended): /tmp copy of packaged demo.db
 */
export const RAILWAY_DEFAULT_SQLITE_PATH = "/app/data/crm.db";
export const LOCAL_DEFAULT_SQLITE_PATH = "file:./prisma/dev.db";
