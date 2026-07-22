import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { BRAND } from "@/lib/constants";

/**
 * Server Component form posts to /api/preview-unlock (no client Server Action).
 * Avoids Vercel Server Action binding issues for the shared preview password.
 */
export default async function PreviewGatePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const message =
    error === "denied"
      ? "Incorrect preview password."
      : error === "invalid"
        ? "Could not read the form. Please try again."
        : null;

  return (
    <div className="login-page flex min-h-screen items-center justify-center overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
      <div className="w-full max-w-md">
        <div className="login-logo mb-5 sm:mb-6">
          <div className="login-logo-frame">
            <BrandLogo
              variant="full"
              preferSvg
              priority
              alt={BRAND.name}
              className="login-logo-img !max-w-none !object-center"
            />
          </div>
        </div>
        <div className="mb-6 text-center sm:mb-8">
          <h1 className="auth-intro-title text-lg font-semibold">
            {BRAND.name} preview
          </h1>
          <p className="auth-intro-copy mt-1 text-sm">
            This prototype is password protected for private review.
          </p>
        </div>

        <div className="auth-card p-6 sm:p-8">
          <form className="space-y-4" action="/api/preview-unlock" method="post">
            <label className="block">
              <span className="label">Preview access password</span>
              <input
                className="input"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Enter the shared preview password"
              />
            </label>
            {message ? (
              <div className="login-error rounded-lg border px-3 py-2 text-sm" role="alert">
                {message}
              </div>
            ) : null}
            <button type="submit" className="btn btn-primary w-full">
              Continue to CRM login
            </button>
          </form>
          <p className="mt-4 text-xs text-slate-500">
            Demo data only. Not connected to HubSpot, n8n, Outlook, Zoom or
            production systems.
          </p>
          <p className="mt-3 text-center text-sm text-slate-500">
            <Link href="/login" className="font-medium text-[#0f6bff] hover:underline">
              Skip to login
            </Link>{" "}
            (only works if the gate is unlocked or disabled)
          </p>
        </div>
      </div>
    </div>
  );
}
