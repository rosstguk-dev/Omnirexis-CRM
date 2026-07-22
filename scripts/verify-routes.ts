/**
 * Smoke-check key CRM routes against a running server (default localhost:3001).
 * Usage: BASE_URL=http://localhost:3001 npm run verify:routes
 */
const base = process.env.BASE_URL ?? "http://localhost:3001";

const publicRoutes = ["/login", "/register", "/preview-gate"];
const protectedRoutes = [
  "/",
  "/leads",
  "/contacts",
  "/companies",
  "/deals",
  "/pipeline",
  "/tasks",
  "/calendar",
  "/communications",
  "/automations",
  "/reports",
  "/documents",
  "/settings",
];

async function check(path: string) {
  const res = await fetch(`${base}${path}`, { redirect: "manual" });
  return { path, status: res.status, location: res.headers.get("location") };
}

async function main() {
  console.log(`Verifying routes against ${base}`);
  const results: { path: string; status: number; location: string | null }[] =
    [];

  for (const path of publicRoutes) {
    results.push(await check(path));
  }
  for (const path of protectedRoutes) {
    results.push(await check(path));
  }

  let failed = 0;
  for (const r of results) {
    const ok =
      r.status === 200 ||
      r.status === 307 ||
      r.status === 302 ||
      r.status === 308;
    if (!ok) failed += 1;
    console.log(
      `${ok ? "OK" : "FAIL"} ${r.status} ${r.path}${r.location ? ` → ${r.location}` : ""}`,
    );
  }

  // Protected routes without session should redirect to login (or preview-gate)
  for (const r of results.filter((x) => protectedRoutes.includes(x.path))) {
    if (r.status === 200) {
      console.warn(
        `WARN ${r.path} returned 200 without session (expected redirect)`,
      );
    }
  }

  if (failed) {
    console.error(`\n${failed} route(s) failed`);
    process.exit(1);
  }
  console.log("\nRoute smoke checks passed.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
