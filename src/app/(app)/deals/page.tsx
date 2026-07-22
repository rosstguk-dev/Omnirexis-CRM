import Link from "next/link";
import { Badge, ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatCurrency, formatDate } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DealsPage() {
  const user = await requireUser();
  const deals = await prisma.deal.findMany({
    where: { organizationId: user.organizationId, deletedAt: null },
    include: { company: true, owner: true, stage: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Deals"
        description="Manage opportunities, value and ownership."
        actions={
          <>
            <ButtonLink href="/pipeline" variant="secondary">Pipeline board</ButtonLink>
            <ButtonLink href="/deals/new">New deal</ButtonLink>
          </>
        }
      />
      {deals.length === 0 ? (
        <EmptyState
          title="No deals"
          description="Create a deal or convert a qualified lead."
          action={<ButtonLink href="/deals/new">New deal</ButtonLink>}
        />
      ) : (
        <Card className="table-wrap overflow-hidden">
          <table className="data">
            <thead>
              <tr>
                <th>Deal</th>
                <th>Stage</th>
                <th>Value</th>
                <th>Probability</th>
                <th>Owner</th>
                <th>Close</th>
                <th>Priority</th>
              </tr>
            </thead>
            <tbody>
              {deals.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link href={`/deals/${d.id}`} className="font-medium text-sky-300 hover:underline">
                      {d.name}
                    </Link>
                    <div className="text-xs text-slate-500">{d.company?.name ?? "—"}</div>
                  </td>
                  <td><Badge>{d.stage.name}</Badge></td>
                  <td>{formatCurrency(d.value)}</td>
                  <td>{d.probability}%</td>
                  <td className="text-slate-400">{d.owner?.name ?? "—"}</td>
                  <td className="text-slate-400">{formatDate(d.expectedClose)}</td>
                  <td className="capitalize text-slate-400">{d.priority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
