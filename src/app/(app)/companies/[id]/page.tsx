import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AiCallout,
  Badge,
  ButtonLink,
  Card,
  Field,
  PageHeader,
  SubmitButton,
  TextArea,
} from "@/components/ui";
import { deleteCompany, updateCompany } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { formatCurrency } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const company = await prisma.company.findFirst({
    where: { id, organizationId: user.organizationId, deletedAt: null },
    include: {
      contacts: { where: { deletedAt: null }, orderBy: { lastName: "asc" } },
      deals: { where: { deletedAt: null }, include: { stage: true } },
      activities: { orderBy: { createdAt: "desc" }, take: 10 },
      documents: { where: { deletedAt: null }, take: 8 },
    },
  });
  if (!company) notFound();

  return (
    <div>
      <PageHeader
        title={company.name}
        description={`${company.industry ?? "Account"} · Prospect score ${company.prospectScore}`}
        actions={
          <>
            <ButtonLink href="/companies" variant="secondary">Back</ButtonLink>
            <form action={deleteCompany}>
              <input type="hidden" name="id" value={company.id} />
              <SubmitButton variant="danger">Delete</SubmitButton>
            </form>
          </>
        }
      />

      <div className="mb-4 grid gap-3 lg:grid-cols-3">
        <AiCallout title="Current systems" kind="confirmed">
          CRM: {company.currentCrm ?? "—"} · Phone: {company.currentPhoneSystem ?? "—"} · Systems: {company.currentSystems ?? "—"}
        </AiCallout>
        <AiCallout title="Automation opportunity" kind="recommendation">
          {company.automationOpportunities ?? "Map repetitive tasks in the assessment section."}
        </AiCallout>
        <AiCallout title="Revenue opportunity" kind="estimate">
          {company.estimatedRevenueOpportunity ?? "Add estimated revenue opportunity after discovery."}
        </AiCallout>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Company details</h2>
          <form action={updateCompany} className="space-y-4">
            <input type="hidden" name="id" value={company.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" name="name" required defaultValue={company.name} />
              <Field label="Website" name="website" defaultValue={company.website} />
              <Field label="Industry" name="industry" defaultValue={company.industry} />
              <Field label="Size" name="size" defaultValue={company.size} />
              <Field label="Estimated revenue" name="estimatedRevenue" type="number" defaultValue={company.estimatedRevenue ?? undefined} />
              <Field label="Phone" name="phone" defaultValue={company.phone} />
              <Field label="City" name="city" defaultValue={company.city} />
              <Field label="Country" name="country" defaultValue={company.country} />
              <Field label="Lead score" name="leadScore" type="number" defaultValue={company.leadScore} />
              <Field label="Prospect score" name="prospectScore" type="number" defaultValue={company.prospectScore} />
              <Field label="Current CRM" name="currentCrm" defaultValue={company.currentCrm} />
              <Field label="Current phone system" name="currentPhoneSystem" defaultValue={company.currentPhoneSystem} />
            </div>
            <Field label="Address" name="address" defaultValue={company.address} />
            <Field label="Current systems" name="currentSystems" defaultValue={company.currentSystems} />
            <TextArea label="Notes" name="notes" defaultValue={company.notes} />

            <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
              <h3 className="mb-3 text-sm font-semibold text-sky-200">
                Omnirexis Opportunity Assessment
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextArea label="Operational pain points" name="painPoints" defaultValue={company.painPoints} rows={2} />
                <TextArea label="Repetitive tasks" name="repetitiveTasks" defaultValue={company.repetitiveTasks} rows={2} />
                <TextArea label="Customer service issues" name="customerServiceIssues" defaultValue={company.customerServiceIssues} rows={2} />
                <TextArea label="Sales inefficiencies" name="salesInefficiencies" defaultValue={company.salesInefficiencies} rows={2} />
                <TextArea label="Marketing inefficiencies" name="marketingInefficiencies" defaultValue={company.marketingInefficiencies} rows={2} />
                <TextArea label="Automation opportunities" name="automationOpportunities" defaultValue={company.automationOpportunities} rows={2} />
                <TextArea label="AI implementation opportunities" name="aiOpportunities" defaultValue={company.aiOpportunities} rows={2} />
                <Field label="Estimated time savings" name="estimatedTimeSavings" defaultValue={company.estimatedTimeSavings} />
                <Field label="Estimated cost savings" name="estimatedCostSavings" defaultValue={company.estimatedCostSavings} />
                <Field label="Estimated revenue opportunity" name="estimatedRevenueOpportunity" defaultValue={company.estimatedRevenueOpportunity} />
              </div>
              <div className="mt-4">
                <TextArea label="Recommended Omnirexis services" name="recommendedServices" defaultValue={company.recommendedServices} rows={3} />
              </div>
            </div>

            <div className="flex justify-end"><SubmitButton>Save changes</SubmitButton></div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-semibold">Decision makers & contacts</h3>
            <div className="mt-3 space-y-2">
              {company.contacts.map((c) => (
                <Link key={c.id} href={`/contacts/${c.id}`} className="block rounded-xl border border-[var(--border)] px-3 py-2 text-sm hover:bg-sky-500/5">
                  <div className="font-medium">{c.firstName} {c.lastName}</div>
                  <div className="text-xs text-slate-500">{c.jobTitle ?? c.email ?? "—"}</div>
                </Link>
              ))}
              {company.contacts.length === 0 ? <p className="text-sm text-slate-500">No contacts linked.</p> : null}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold">Deals</h3>
            <div className="mt-3 space-y-2">
              {company.deals.map((d) => (
                <Link key={d.id} href={`/deals/${d.id}`} className="block rounded-xl border border-[var(--border)] px-3 py-2 text-sm hover:bg-sky-500/5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{d.name}</span>
                    <Badge>{d.stage.name}</Badge>
                  </div>
                  <div className="text-xs text-slate-500">{formatCurrency(d.value)}</div>
                </Link>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold">Activity</h3>
            <div className="mt-3 space-y-2">
              {company.activities.map((a) => (
                <div key={a.id} className="text-sm">
                  <div className="text-slate-200">{a.title}</div>
                  <div className="text-xs text-slate-500">{a.createdAt.toLocaleString("en-GB")}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
