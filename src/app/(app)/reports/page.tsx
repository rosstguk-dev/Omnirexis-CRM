import { Card, PageHeader, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatCurrency } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string }>;
}) {
  const user = await requireUser();
  const orgId = user.organizationId;
  const { source } = await searchParams;

  const [leads, deals, tasks, meetings, users] = await Promise.all([
    prisma.lead.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        ...(source ? { source } : {}),
      },
    }),
    prisma.deal.findMany({
      where: { organizationId: orgId, deletedAt: null },
      include: { stage: true, owner: true },
    }),
    prisma.task.findMany({
      where: { organizationId: orgId, deletedAt: null },
    }),
    prisma.meeting.findMany({
      where: { organizationId: orgId, deletedAt: null },
    }),
    prisma.user.findMany({ where: { organizationId: orgId } }),
  ]);

  const won = deals.filter((d) => d.stage.isWon);
  const lost = deals.filter((d) => d.stage.isLost);
  const open = deals.filter((d) => !d.stage.isWon && !d.stage.isLost);
  const winRate =
    won.length + lost.length
      ? Math.round((won.length / (won.length + lost.length)) * 100)
      : 0;
  const pipelineValue = open.reduce((s, d) => s + d.value, 0);
  const forecast = open.reduce((s, d) => s + d.value * (d.probability / 100), 0);
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  // This dynamic server-rendered report intentionally evaluates staleness at request time.
  // eslint-disable-next-line react-hooks/purity
  const reportTime = Date.now();
  const stalled = open.filter((d) => {
    const days = (reportTime - d.stageEnteredAt.getTime()) / 86400000;
    return days >= 14 || !d.nextAction;
  });

  const byStage = new Map<string, { name: string; count: number; value: number; color: string }>();
  for (const d of deals) {
    const cur = byStage.get(d.stageId) ?? {
      name: d.stage.name,
      count: 0,
      value: 0,
      color: d.stage.color,
    };
    cur.count += 1;
    cur.value += d.value;
    byStage.set(d.stageId, cur);
  }

  const bySource = new Map<string, number>();
  for (const l of leads) {
    const key = l.source || "Unknown";
    bySource.set(key, (bySource.get(key) ?? 0) + 1);
  }

  const byOwner = new Map<string, number>();
  for (const d of deals) {
    const key = d.owner?.name ?? "Unassigned";
    byOwner.set(key, (byOwner.get(key) ?? 0) + d.value);
  }

  const maxStage = Math.max(...[...byStage.values()].map((s) => s.value), 1);

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Clear sales intelligence without enterprise clutter."
      />

      <Card className="mb-4 p-3">
        <form className="flex flex-wrap items-end gap-2">
          <label className="block">
            <span className="label">Lead source filter</span>
            <select className="select" name="source" defaultValue={source ?? ""}>
              <option value="">All sources</option>
              {[...bySource.keys()].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
              {["Website", "Referral", "LinkedIn", "Cold outreach"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-secondary">Apply filters</button>
        </form>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Lead conversion" value={`${leads.filter((l) => l.convertedAt).length}/${leads.length || 1}`} hint="Converted / total leads" />
        <StatCard label="Win rate" value={`${winRate}%`} tone="success" />
        <StatCard label="Pipeline value" value={formatCurrency(pipelineValue)} tone="electric" />
        <StatCard label="Revenue forecast" value={formatCurrency(forecast)} hint="Probability weighted" tone="warning" />
        <StatCard label="Deals by stage" value={String(open.length)} hint="Open deals" />
        <StatCard label="Tasks completed" value={String(completedTasks)} />
        <StatCard label="Meetings booked" value={String(meetings.length)} />
        <StatCard label="Stalled deals" value={String(stalled.length)} tone={stalled.length ? "danger" : "default"} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-semibold">Deals by stage</h3>
          <div className="mt-4 space-y-3">
            {[...byStage.values()].map((s) => (
              <div key={s.name}>
                <div className="mb-1 flex justify-between text-xs text-slate-400">
                  <span>{s.name} ({s.count})</span>
                  <span>{formatCurrency(s.value)}</span>
                </div>
                <div className="h-2 rounded-full bg-black/30">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(6, (s.value / maxStage) * 100)}%`,
                      background: s.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">Lead source performance</h3>
          <div className="mt-4 space-y-2">
            {[...bySource.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([name, count]) => (
                <div key={name} className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">{name}</span>
                  <span className="font-medium text-slate-100">{count}</span>
                </div>
              ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">Sales by owner</h3>
          <div className="mt-4 space-y-2">
            {[...byOwner.entries()].map(([name, value]) => (
              <div key={name} className="flex items-center justify-between text-sm">
                <span className="text-slate-300">{name}</span>
                <span className="font-medium text-slate-100">{formatCurrency(value)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">Stalled / at-risk deals</h3>
          <div className="mt-4 space-y-2">
            {stalled.map((d) => (
              <a key={d.id} href={`/deals/${d.id}`} className="block rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-sm hover:bg-amber-500/10">
                <div className="font-medium text-slate-100">{d.name}</div>
                <div className="text-xs text-slate-500">
                  {formatCurrency(d.value)} · {d.nextAction ? "Long stage time" : "No next action"}
                </div>
              </a>
            ))}
            {stalled.length === 0 ? (
              <p className="text-sm text-slate-500">No stalled deals. Strong pipeline hygiene.</p>
            ) : null}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="font-semibold">Team activity snapshot</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {users.map((u) => {
              const owned = deals.filter((d) => d.ownerId === u.id).length;
              const done = tasks.filter((t) => t.assigneeId === u.id && t.status === "completed").length;
              return (
                <div key={u.id} className="rounded-xl border border-[var(--border)] bg-black/20 p-3">
                  <div className="font-medium text-slate-100">{u.name}</div>
                  <div className="mt-1 text-xs capitalize text-slate-500">{u.role.replaceAll("_", " ")}</div>
                  <div className="mt-2 text-xs text-slate-400">{owned} deals · {done} tasks done</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
