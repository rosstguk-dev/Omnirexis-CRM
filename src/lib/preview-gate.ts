/**
 * Edge-safe preview gate token helpers (Web Crypto).
 * Used by proxy (Edge) and unlock route (Node).
 * Password is always read from process.env at call time (never baked at build).
 */

export const PREVIEW_GATE_COOKIE = "omnirexis_preview_gate";

async function sha256Hex(value: string) {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Same normalization as server unlock path (trim / strip wrapping quotes). */
function gateSecret() {
  const raw = process.env.PREVIEW_GATE_PASSWORD;
  if (raw == null) return "";
  let v = String(raw).replace(/^\uFEFF/, "").trim();
  if (v.length >= 2) {
    const q = v[0];
    if ((q === '"' || q === "'") && v[v.length - 1] === q) {
      v = v.slice(1, -1).trim();
    }
  }
  return v;
}

/** Cookie value that proves the visitor passed the optional preview gate. */
export async function createPreviewGateToken() {
  const secret = gateSecret();
  if (!secret) return "";
  return sha256Hex(`omnirexis-preview-gate:v1:${secret}`);
}

export async function verifyPreviewGateToken(token: string | undefined | null) {
  if (!token) return false;
  const expected = await createPreviewGateToken();
  if (!expected || token.length !== expected.length) return false;

  // Constant-time-ish compare
  let mismatch = 0;
  for (let i = 0; i < token.length; i += 1) {
    mismatch |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return mismatch === 0;
}
