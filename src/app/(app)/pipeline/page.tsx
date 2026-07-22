import { PipelineKanban } from "@/components/pipeline/kanban";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<{ owner?: string }>;
}) {
  const user = await requireUser();
  const { owner } = await searchParams;

  const pipeline = await prisma.pipeline.findFirst({
    where: { organizationId: user.organizationId, isDefault: true },
    include: {
      stages: {
        orderBy: { position: "asc" },
        include: {
          deals: {
            where: {
              deletedAt: null,
              ...(owner ? { ownerId: owner } : {}),
            },
            include: { company: true, owner: true },
            orderBy: { value: "desc" },
          },
        },
      },
    },
  });

  const users = await prisma.user.findMany({
    where: { organizationId: user.organizationId, active: true },
    orderBy: { name: "asc" },
  });

  const stages =
    pipeline?.stages.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      isWon: s.isWon,
      isLost: s.isLost,
      deals: s.deals.map((d) => ({
        id: d.id,
        name: d.name,
        value: d.value,
        priority: d.priority,
        expectedClose: d.expectedClose?.toISOString() ?? null,
        nextAction: d.nextAction,
        stageEnteredAt: d.stageEnteredAt.toISOString(),
        companyName: d.company?.name ?? null,
        ownerName: d.owner?.name ?? null,
        stageId: d.stageId,
      })),
    })) ?? [];

  return (
    <div>
      <PageHeader
        title="Pipeline"
        description="Drag deals between stages. Stalled deals and missing next actions are highlighted."
        actions={
          <>
            <ButtonLink href="/deals/new">New deal</ButtonLink>
            <ButtonLink href="/settings?tab=pipelines" variant="secondary">
              Configure stages
            </ButtonLink>
          </>
        }
      />

      <Card className="mb-4 p-3">
        <form className="flex flex-wrap items-end gap-2">
          <label className="block">
            <span className="label">Filter by owner</span>
            <select className="select" name="owner" defaultValue={owner ?? ""}>
              <option value="">All owners</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-secondary">Apply</button>
        </form>
      </Card>

      {stages.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-400">
          No pipeline configured. Seed demo data or create stages in Settings.
        </Card>
      ) : (
        <PipelineKanban stages={stages} />
      )}
    </div>
  );
}
