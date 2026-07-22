import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  Field,
  PageHeader,
  SelectField,
  SubmitButton,
  TextArea,
} from "@/components/ui";
import { createAutomation, toggleAutomation } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import {
  AUTOMATION_ACTIONS,
  AUTOMATION_TRIGGERS,
  labelOf,
} from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AutomationsPage() {
  const user = await requireUser();
  const automations = await prisma.automation.findMany({
    where: { organizationId: user.organizationId },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Automations"
        description="Simple Trigger → Condition → Action builder. n8n-ready webhooks supported — not connected to live workflows."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-2 h-fit">
          <h3 className="mb-1 font-semibold">Create automation</h3>
          <p className="mb-4 text-xs text-slate-500">
            Visual builder structure. Actions execute locally or queue webhooks later.
          </p>
          <form action={createAutomation} className="space-y-3">
            <Field label="Name" name="name" required placeholder="New lead → create follow-up task" />
            <TextArea label="Description" name="description" rows={2} />

            <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 space-y-3">
              <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-sky-300">
                1. Trigger
              </div>
              <SelectField
                label="When this happens"
                name="triggerType"
                options={AUTOMATION_TRIGGERS.map((t) => ({ value: t.id, label: t.label }))}
              />
            </div>

            <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 space-y-3">
              <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-violet-300">
                2. Condition (optional)
              </div>
              <SelectField
                label="Only if"
                name="conditionType"
                emptyLabel="Always run"
                options={[
                  { value: "score_above_60", label: "Lead score above 60" },
                  { value: "value_above_10k", label: "Deal value above £10k" },
                  { value: "source_website", label: "Source is Website" },
                  { value: "owner_assigned", label: "Owner is assigned" },
                ]}
              />
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-3">
              <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-emerald-300">
                3. Action
              </div>
              <SelectField
                label="Then do this"
                name="actionType"
                options={AUTOMATION_ACTIONS.map((a) => ({ value: a.id, label: a.label }))}
              />
              <Field label="Action config (JSON, optional)" name="actionConfig" placeholder='{"priority":"high"}' />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" name="enabled" defaultChecked className="rounded" />
              Enable automation
            </label>
            <SubmitButton>Save automation</SubmitButton>
          </form>
        </Card>

        <div className="lg:col-span-3 space-y-3">
          {automations.length === 0 ? (
            <EmptyState
              title="No automations yet"
              description="Create your first Trigger → Condition → Action flow."
            />
          ) : (
            automations.map((a) => (
              <Card key={a.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-100">{a.name}</h3>
                      <Badge tone={a.enabled ? "success" : "muted"}>
                        {a.enabled ? "Enabled" : "Paused"}
                      </Badge>
                    </div>
                    {a.description ? (
                      <p className="mt-1 text-sm text-slate-400">{a.description}</p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="badge">Trigger: {labelOf(AUTOMATION_TRIGGERS, a.triggerType)}</span>
                      <span className="text-slate-600">→</span>
                      {a.conditionType ? (
                        <>
                          <span className="badge-muted badge">If: {a.conditionType}</span>
                          <span className="text-slate-600">→</span>
                        </>
                      ) : null}
                      <span className="badge-success badge">
                        Action: {labelOf(AUTOMATION_ACTIONS, a.actionType)}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      Runs: {a.runCount}
                      {a.lastRunAt ? ` · Last run ${a.lastRunAt.toLocaleString("en-GB")}` : " · Never ran"}
                    </div>
                  </div>
                  <form action={toggleAutomation}>
                    <input type="hidden" name="id" value={a.id} />
                    <SubmitButton variant="secondary">
                      {a.enabled ? "Pause" : "Enable"}
                    </SubmitButton>
                  </form>
                </div>
              </Card>
            ))
          )}

          <Card className="p-4 text-sm text-slate-400">
            <div className="font-semibold text-slate-200">n8n & webhooks</div>
            <p className="mt-1">
              Use action <strong className="text-slate-300">Send data to n8n</strong> or configure
              webhooks in Settings. This CRM will not modify any existing n8n workflows.
            </p>
            <ButtonLink href="/settings?tab=webhooks" variant="secondary" className="mt-3">
              Open webhook settings
            </ButtonLink>
          </Card>
        </div>
      </div>
    </div>
  );
}
