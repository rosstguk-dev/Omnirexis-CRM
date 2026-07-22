import Link from "next/link";
import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import {
  LEAD_STATUSES,
  formatCurrency,
  formatDate,
  fullName,
  labelOf,
} from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; view?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const status = sp.status ?? "";
  const view = sp.view === "cards" ? "cards" : "list";

  const leads = await prisma.lead.findMany({
    where: {
      organizationId: user.organizationId,
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { firstName: { contains: q } },
              { lastName: { contains: q } },
              { email: { contains: q } },
              { companyName: { contains: q } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    },
    include: { owner: true, company: true },
    orderBy: [{ score: "desc" }, { updatedAt: "desc" }],
  });

  return (
    <div>
      <PageHeader
        title="Leads"
        description="Capture, score and convert opportunities before they enter the pipeline."
        actions={<ButtonLink href="/leads/new">New lead</ButtonLink>}
      />

      <Card className="mb-4 p-3">
        <form className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="block flex-1">
            <span className="label">Search</span>
            <input className="input" name="q" defaultValue={q} placeholder="Name, email, company, phone" />
          </label>
          <label className="block sm:w-48">
            <span className="label">Status</span>
            <select className="select" name="status" defaultValue={status}>
              <option value="">All statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>
          <label className="block sm:w-36">
            <span className="label">View</span>
            <select className="select" name="view" defaultValue={view}>
              <option value="list">List</option>
              <option value="cards">Cards</option>
            </select>
          </label>
          <button type="submit" className="btn btn-secondary">Apply</button>
        </form>
      </Card>

      {leads.length === 0 ? (
        <EmptyState
          title="No leads match"
          description="Add a lead or clear filters to see your funnel."
          action={<ButtonLink href="/leads/new">New lead</ButtonLink>}
        />
      ) : view === "cards" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {leads.map((lead) => (
            <Link key={lead.id} href={`/leads/${lead.id}`} className="card card-hover p-4 block">
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-slate-50">
                  {fullName(lead.firstName, lead.lastName)}
                </div>
                <Badge>{labelOf(LEAD_STATUSES, lead.status)}</Badge>
              </div>
              <div className="mt-1 text-sm text-slate-400">
                {lead.companyName ?? lead.company?.name ?? "No company"}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                <span>Score {lead.score}</span>
                <span>{formatCurrency(lead.estimatedValue)}</span>
                <span>{lead.source ?? "No source"}</span>
              </div>
              <div className="mt-2 text-xs text-slate-500">
                Follow-up {formatDate(lead.nextFollowUpAt)} · {lead.owner?.name ?? "Unassigned"}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <Card className="table-wrap overflow-hidden">
          <table className="data">
            <thead>
              <tr>
                <th>Lead</th>
                <th>Status</th>
                <th>Source</th>
                <th>Score</th>
                <th>Value</th>
                <th>Owner</th>
                <th>Next follow-up</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id}>
                  <td>
                    <Link href={`/leads/${lead.id}`} className="font-medium text-sky-300 hover:underline">
                      {fullName(lead.firstName, lead.lastName)}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {lead.companyName ?? lead.email ?? lead.phone ?? "—"}
                    </div>
                  </td>
                  <td><Badge>{labelOf(LEAD_STATUSES, lead.status)}</Badge></td>
                  <td className="text-slate-400">{lead.source ?? "—"}</td>
                  <td>{lead.score}</td>
                  <td>{formatCurrency(lead.estimatedValue)}</td>
                  <td className="text-slate-400">{lead.owner?.name ?? "—"}</td>
                  <td className="text-slate-400">{formatDate(lead.nextFollowUpAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
