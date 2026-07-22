"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { demoLoginAction, loginAction } from "@/lib/actions/auth";
import { BRAND } from "@/lib/constants";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="login-page flex min-h-screen items-center justify-center overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
      <div className="w-full max-w-md">
        {/* Official colour wordmark — no separate “Intelligence, Automated.” HTML */}
        <div className="login-logo mb-6 sm:mb-8">
          <div className="login-logo-frame">
            <BrandLogo
              variant="full"
              preferSvg
              priority
              alt={BRAND.name}
              className="login-logo-img !max-w-none !object-center"
            />
          </div>
          <h1 className="sr-only">{BRAND.name}</h1>
        </div>

        <div className="auth-card p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-slate-50">Sign in</h2>
          <p className="mt-1 text-sm text-slate-400">
            Isolated CRM prototype — demo data only. Not connected to live
            Omnirexis website, HubSpot, n8n, Outlook or Zoom.
          </p>

          <form
            className="mt-6 space-y-4"
            action={(fd) => {
              startTransition(async () => {
                const res = await loginAction(fd);
                if (res?.error) setError(res.error);
              });
            }}
          >
            <label className="block">
              <span className="label">Email</span>
              <input
                className="input"
                name="email"
                type="email"
                required
                defaultValue="demo.owner@example.com"
                autoComplete="username"
              />
            </label>
            <label className="block">
              <span className="label">Password</span>
              <input
                className="input"
                name="password"
                type="password"
                required
                defaultValue="omnirexis"
                autoComplete="current-password"
              />
            </label>
            {error ? (
              <div
                className="login-error rounded-lg border px-3 py-2 text-sm"
                role="alert"
              >
                {error}
              </div>
            ) : null}
            <button type="submit" className="btn btn-primary w-full" disabled={pending}>
              {pending ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <form
            className="mt-3"
            action={() => {
              startTransition(async () => {
                const res = await demoLoginAction();
                if (res?.error) setError(res.error);
              });
            }}
          >
            <button type="submit" className="btn btn-secondary w-full" disabled={pending}>
              Enter demo mode
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Enter demo mode to create or reuse the fictional Preview workspace.
            Public registration remains disabled on preview deployments.
          </p>
          <p className="mt-3 text-center text-sm text-slate-500">
            Local testing only:{" "}
            <Link href="/register" className="font-medium text-[#0f6bff] hover:underline">
              Create account
            </Link>
          </p>
        </div>

        <p className="login-footer mt-6 text-center text-xs">
          Separate Vercel project only — never deploys over the Omnirexis website.
        </p>
      </div>
    </div>
  );
}
