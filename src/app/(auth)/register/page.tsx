"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { registerAction } from "@/lib/actions/auth";
import { BRAND } from "@/lib/constants";

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Client cannot read server config; form action enforces allowRegistration.
  // UI still available for local; preview shows server error if disabled.

  return (
    <div className="app-bg flex min-h-screen items-center justify-center px-4 py-10">
      <div className="auth-card w-full max-w-md p-6 sm:p-8">
        <div className="mb-5 flex max-w-[200px]">
          <BrandLogo variant="full" preferSvg priority className="!max-w-[200px]" />
        </div>
        <h1 className="text-xl font-semibold text-slate-50">Create your CRM</h1>
        <p className="mt-1 text-sm text-slate-400">
          {BRAND.name} — new isolated workspace.
        </p>
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Preview deployments disable public registration by default. Use the
          demo login on the sign-in page unless ALLOW_REGISTRATION=true is set
          for local testing.
        </p>
        <form
          className="mt-6 space-y-4"
          action={(fd) => {
            startTransition(async () => {
              const res = await registerAction(fd);
              if (res?.error) setError(res.error);
            });
          }}
        >
          <label className="block">
            <span className="label">Your name</span>
            <input className="input" name="name" required />
          </label>
          <label className="block">
            <span className="label">Work email</span>
            <input className="input" name="email" type="email" required />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input className="input" name="password" type="password" required minLength={6} />
          </label>
          <label className="block">
            <span className="label">Company name</span>
            <input className="input" name="companyName" required />
          </label>
          {error ? (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
              {error}
            </div>
          ) : null}
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Creating…" : "Create account"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          Already have access?{" "}
          <Link href="/login" className="text-sky-300 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
