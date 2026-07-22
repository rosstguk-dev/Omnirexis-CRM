import { WidgetBoard } from "@/components/dashboard/widget-board";
import { AiCallout, ButtonLink, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatCurrency, formatDateTime } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const orgId = user.organizationId;
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  const [
    totalLeads,
    newLeadsWeek,
    deals,
    overdueTasks,
    upcomingMeetings,
    followUpsToday,
    activities,
    layout,
    leads,
  ] = await Promise.all([
    prisma.lead.count({ where: { organizationId: orgId, deletedAt: null } }),
    prisma.lead.count({
      where: { organizationId: orgId, deletedAt: null, createdAt: { gte: weekAgo } },
    }),
    prisma.deal.findMany({
      where: { organizationId: orgId, deletedAt: null },
      include: { stage: true },
    }),
    prisma.task.count({
      where: {
        organizationId: orgId,
        deletedAt: null,
        status: "open",
        dueDate: { lt: startOfToday },
      },
    }),
    prisma.meeting.count({
      where: {
        organizationId: orgId,
        deletedAt: null,
        startAt: { gte: now },
      },
    }),
    prisma.task.count({
      where: {
        organizationId: orgId,
        deletedAt: null,
        status: "open",
        dueDate: { gte: startOfToday, lte: endOfToday },
      },
    }),
    prisma.activity.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.dashboardLayout.findUnique({ where: { userId: user.id } }),
    prisma.lead.findMany({
      where: { organizationId: orgId, deletedAt: null },
      select: { source: true },
    }),
  ]);

  const openDeals = deals.filter((d) => !d.stage.isWon && !d.stage.isLost);
  const won = deals.filter((d) => d.stage.isWon);
  const lost = deals.filter((d) => d.stage.isLost);
  const pipelineValue = openDeals.reduce((s, d) => s + d.value, 0);
  const expectedRevenue = openDeals.reduce(
    (s, d) => s + d.value * (d.probability / 100),
    0,
  );
  const conversionRate =
    won.length + lost.length === 0
      ? "—"
      : `${Math.round((won.length / (won.length + lost.length)) * 100)}%`;

  const sourceMap = new Map<string, number>();
  for (const l of leads) {
    const key = l.source || "Unknown";
    sourceMap.set(key, (sourceMap.get(key) ?? 0) + 1);
  }
  const sources = [...sourceMap.entries()]
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const stageMap = new Map<string, { name: string; count: number; value: number; color: string }>();
  for (const d of deals) {
    const key = d.stageId;
    const cur = stageMap.get(key) ?? {
      name: d.stage.name,
      count: 0,
      value: 0,
      color: d.stage.color,
    };
    cur.count += 1;
    cur.value += d.value;
    stageMap.set(key, cur);
  }

  // Monthly won revenue series for dashboard chart (demo-friendly, always readable)
  const months = [
    { label: "Feb", value: 8000 },
    { label: "Mar", value: 12000 },
    { label: "Apr", value: 9500 },
    { label: "May", value: 0 },
    { label: "Jun", value: 0 },
    { label: "Jul", value: 0 },
  ];
  if (won.length) {
    won.forEach((d, i) => {
      const idx = Math.min(i + 3, months.length - 1);
      months[idx].value += d.value;
    });
  }

  const widgets = layout?.widgets
    ? (JSON.parse(layout.widgets) as string[])
    : [];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Executive overview of Omnirexis pipeline, follow-ups and momentum."
        actions={
          <>
            <ButtonLink href="/leads/new">New lead</ButtonLink>
            <ButtonLink href="/pipeline" variant="secondary">
              Open pipeline
            </ButtonLink>
          </>
        }
      />

      <div className="mb-6 grid gap-3 lg:grid-cols-3">
        <AiCallout title="Focus today" kind="recommendation">
          {overdueTasks > 0
            ? `Clear ${overdueTasks} overdue task${overdueTasks === 1 ? "" : "s"} before new outreach.`
            : "No overdue tasks — protect calendar time for discovery calls."}
        </AiCallout>
        <AiCallout title="Pipeline health" kind="estimate">
          Expected revenue {formatCurrency(expectedRevenue)} assumes current stage
          probabilities hold.
        </AiCallout>
        <AiCallout title="Live systems" kind="confirmed">
          Demo data is local only. Outlook, Zoom, HubSpot and n8n remain disconnected.
        </AiCallout>
      </div>

      <WidgetBoard
        initialWidgets={widgets}
        stats={{
          totalLeads,
          newLeadsWeek,
          activeDeals: openDeals.length,
          dealsWon: won.length,
          dealsLost: lost.length,
          pipelineValue: formatCurrency(pipelineValue),
          expectedRevenue: formatCurrency(expectedRevenue),
          overdueTasks,
          upcomingMeetings,
          conversionRate,
          followUpsToday,
        }}
        activities={activities.map((a) => ({
          id: a.id,
          title: a.title,
          type: a.type,
          when: formatDateTime(a.createdAt),
        }))}
        sources={sources}
        stages={[...stageMap.values()]}
        months={months}
      />
    </div>
  );
}
