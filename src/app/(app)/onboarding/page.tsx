import {
  completeOnboarding,
  skipOnboarding,
} from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { Card, Field, PageHeader, SubmitButton } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = [
  "Create account",
  "Add company details",
  "Choose pipeline",
  "Import contacts",
  "Connect Outlook",
  "Connect Zoom",
  "Invite team",
  "Create first automation",
];

export default async function OnboardingPage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Welcome to Omnirexis CRM"
        description="A short setup path. Everything can be skipped — integrations stay disconnected until you connect them later."
      />

      <div className="mb-6 grid gap-2 sm:grid-cols-2">
        {STEPS.map((step, i) => (
          <div
            key={step}
            className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-black/20 px-3 py-2.5 text-sm"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/15 text-xs font-bold text-sky-300">
              {i + 1}
            </span>
            <span className="text-slate-200">{step}</span>
            {i >= 4 ? (
              <span className="ml-auto badge-muted badge">Later</span>
            ) : null}
          </div>
        ))}
      </div>

      <Card className="p-6">
        <h2 className="font-semibold text-slate-100">Company details</h2>
        <p className="mt-1 text-sm text-slate-400">
          Outlook, Zoom, HubSpot import and n8n are integration-ready in Settings —
          not connected in this build.
        </p>
        <form action={completeOnboarding} className="mt-4 space-y-4">
          <Field label="Company name" name="companyName" defaultValue="Omnirexis" />
          <div className="flex flex-wrap gap-2">
            <SubmitButton>Finish setup</SubmitButton>
          </div>
        </form>
        <form action={skipOnboarding} className="mt-3">
          <SubmitButton variant="ghost">Skip for now</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
