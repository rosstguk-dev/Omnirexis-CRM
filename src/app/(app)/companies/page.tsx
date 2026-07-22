import Link from "next/link";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatCurrency } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const user = await requireUser();
  const companies = await prisma.company.findMany({
    where: { organizationId: user.organizationId, deletedAt: null },
    include: {
      _count: { select: { contacts: true, deals: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Companies"
        description="Accounts with opportunity assessment for Omnirexis services."
        actions={<ButtonLink href="/companies/new">New company</ButtonLink>}
      />
      {companies.length === 0 ? (
        <EmptyState
          title="No companies"
          description="Add an account to track decision makers and deals."
          action={<ButtonLink href="/companies/new">New company</ButtonLink>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {companies.map((c) => (
            <Link key={c.id} href={`/companies/${c.id}`} className="card card-hover block p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-slate-50">{c.name}</div>
                <span className="badge">Score {c.prospectScore}</span>
              </div>
              <div className="mt-1 text-sm text-slate-400">
                {c.industry ?? "Industry n/a"} · {c.size ?? "Size n/a"}
              </div>
              <div className="mt-3 flex gap-4 text-xs text-slate-500">
                <span>{c._count.contacts} contacts</span>
                <span>{c._count.deals} deals</span>
                {c.estimatedRevenue ? (
                  <span>{formatCurrency(c.estimatedRevenue)} rev</span>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
