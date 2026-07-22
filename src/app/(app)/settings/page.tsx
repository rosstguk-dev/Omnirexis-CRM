import {
  Badge,
  Card,
  Field,
  PageHeader,
  SubmitButton,
  TextArea,
} from "@/components/ui";
import { saveWebhook } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "team", label: "Team & roles" },
  { id: "pipelines", label: "Pipelines" },
  { id: "fields", label: "Custom fields" },
  { id: "integrations", label: "Integrations" },
  { id: "webhooks", label: "Webhooks / n8n" },
  { id: "data", label: "Import / export" },
  { id: "security", label: "Security" },
  { id: "billing", label: "Billing" },
];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const { tab = "profile" } = await searchParams;

  const [team, pipelines, customFields, webhooks, tags] = await Promise.all([
    prisma.user.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
    }),
    prisma.pipeline.findMany({
      where: { organizationId: user.organizationId },
      include: { stages: { orderBy: { position: "asc" } } },
    }),
    prisma.customField.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { position: "asc" },
    }),
    prisma.webhook.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.tag.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Workspace configuration. Live integrations stay disconnected until you connect them."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <a
            key={t.id}
            href={`/settings?tab=${t.id}`}
            className={`btn ${tab === t.id ? "btn-primary" : "btn-secondary"}`}
          >
            {t.label}
          </a>
        ))}
      </div>

      {tab === "profile" ? (
        <Card className="max-w-xl p-6 space-y-3">
          <h2 className="font-semibold">User profile</h2>
          <div className="text-sm text-slate-400">
            <div><span className="text-slate-500">Name:</span> {user.name}</div>
            <div><span className="text-slate-500">Email:</span> {user.email}</div>
            <div><span className="text-slate-500">Role:</span> <span className="capitalize">{user.role.replaceAll("_", " ")}</span></div>
            <div><span className="text-slate-500">Organisation:</span> {user.organization.name}</div>
          </div>
          <p className="text-xs text-slate-500">Profile editing UI ready for multi-tenant SaaS expansion.</p>
        </Card>
      ) : null}

      {tab === "team" ? (
        <Card className="overflow-hidden">
          <div className="border-b border-[var(--border)] px-5 py-4">
            <h2 className="font-semibold">Team members & roles</h2>
            <p className="text-sm text-slate-400">Default roles: {ROLES.map((r) => r.label).join(", ")}</p>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.id}>
                  <td className="font-medium text-slate-100">{m.name}</td>
                  <td className="text-slate-400">{m.email}</td>
                  <td className="capitalize text-slate-300">{m.role.replaceAll("_", " ")}</td>
                  <td>
                    <Badge tone={m.active ? "success" : "muted"}>
                      {m.active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : null}

      {tab === "pipelines" ? (
        <div className="space-y-4">
          {pipelines.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold">{p.name}</h2>
                {p.isDefault ? <Badge>Default</Badge> : null}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.stages.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm"
                    style={{ borderColor: `${s.color}55` }}
                  >
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-slate-500">{s.probability}% · pos {s.position}</div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Custom pipelines and stage automation rules can be extended without schema rewrites.
              </p>
            </Card>
          ))}
          <Card className="p-5">
            <h3 className="font-semibold">Lead stages</h3>
            <p className="mt-1 text-sm text-slate-400">
              New → Attempted contact → Contacted → Qualified → Meeting booked → Proposal sent → Negotiation → Won / Lost / Not suitable
            </p>
          </Card>
        </div>
      ) : null}

      {tab === "fields" ? (
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-semibold">Custom fields</h2>
            <p className="mt-1 text-sm text-slate-400">
              Entity-scoped fields for leads, contacts, companies and deals.
            </p>
            {customFields.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No custom fields defined yet. Structure is ready for admin UI expansion.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {customFields.map((f) => (
                  <li key={f.id} className="text-sm">
                    <Badge tone="muted">{f.entity}</Badge>{" "}
                    <span className="font-medium">{f.name}</span>{" "}
                    <span className="text-slate-500">({f.fieldType})</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold">Tags</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {tags.map((t) => (
                <span key={t.id} className="badge" style={{ borderColor: t.color }}>
                  {t.name}
                </span>
              ))}
              {tags.length === 0 ? <span className="text-sm text-slate-500">No tags yet</span> : null}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "integrations" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[
            {
              name: "Microsoft Outlook Calendar",
              status: "Ready — not connected",
              detail: "Primary business calendar. Sync events, reminders and availability.",
            },
            {
              name: "Zoom",
              status: "Ready — not connected",
              detail: "Exclusive virtual meeting platform. Meeting links, outcomes and future transcripts.",
            },
            {
              name: "HubSpot import",
              status: "Prepared — live account untouched",
              detail: "Future CSV/API import for contacts, companies, deals, notes, tasks and stages.",
            },
            {
              name: "Email",
              status: "Logging only",
              detail: "Compose/log UI present. No live outbound without explicit later connection.",
            },
          ].map((item) => (
            <Card key={item.name} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{item.name}</h3>
                <Badge tone="warning">{item.status}</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-400">{item.detail}</p>
              <button type="button" className="btn btn-secondary mt-4" disabled>
                Connect (Phase 2)
              </button>
            </Card>
          ))}
        </div>
      ) : null}

      {tab === "webhooks" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-semibold">Add webhook</h2>
            <p className="mt-1 text-sm text-slate-400">
              For future n8n or custom automation. Disabled by default — will not hit live systems until you enable and provide a URL.
            </p>
            <form action={saveWebhook} className="mt-4 space-y-3">
              <Field label="Name" name="name" required placeholder="n8n new-lead hook" />
              <Field label="URL" name="url" required placeholder="https://webhooks.example.com/demo-endpoint" />
              <Field label="Secret" name="secret" placeholder="optional signing secret" />
              <TextArea label="Events (JSON array)" name="events" defaultValue='["lead.created","deal.stage_changed"]' rows={2} />
              <SubmitButton>Save webhook (disabled)</SubmitButton>
            </form>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold">Configured webhooks</h2>
            <div className="mt-3 space-y-3">
              {webhooks.map((w) => (
                <div key={w.id} className="rounded-xl border border-[var(--border)] p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{w.name}</span>
                    <Badge tone={w.enabled ? "success" : "muted"}>
                      {w.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="mt-1 truncate text-xs text-slate-500">{w.url}</div>
                </div>
              ))}
              {webhooks.length === 0 ? (
                <p className="text-sm text-slate-500">No webhooks configured.</p>
              ) : null}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "data" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-semibold">CSV import</h2>
            <p className="mt-2 text-sm text-slate-400">
              Import structure prepared for contacts, companies, deals and HubSpot exports. Upload UI can process files in Phase 2.
            </p>
            <input type="file" accept=".csv" className="mt-4 block w-full text-sm text-slate-400" disabled />
            <button type="button" className="btn btn-secondary mt-3" disabled>
              Import CSV (Phase 2)
            </button>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold">CSV export</h2>
            <p className="mt-2 text-sm text-slate-400">
              Export endpoints can stream contacts, companies, deals and activities for backup or migration.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary" disabled>Export contacts</button>
              <button type="button" className="btn btn-secondary" disabled>Export deals</button>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "security" ? (
        <Card className="p-5 max-w-2xl space-y-3 text-sm text-slate-400">
          <h2 className="font-semibold text-slate-100">Security</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Password hashing with bcrypt</li>
            <li>HTTP-only session cookies</li>
            <li>Role-based write guards on mutations</li>
            <li>Soft deletion on core records</li>
            <li>Audit log table for create/update actions</li>
            <li>Local SQLite database — no production DB connection</li>
          </ul>
          <p>Password reset flow can be added with email provider in Phase 2.</p>
        </Card>
      ) : null}

      {tab === "billing" ? (
        <Card className="p-5 max-w-xl">
          <h2 className="font-semibold">Billing (SaaS placeholder)</h2>
          <p className="mt-2 text-sm text-slate-400">
            Multi-tenant commercial packaging will live here: plans, seats, usage and invoices.
            Not active for the internal Omnirexis build.
          </p>
          <Badge tone="muted">Coming later</Badge>
        </Card>
      ) : null}
    </div>
  );
}
