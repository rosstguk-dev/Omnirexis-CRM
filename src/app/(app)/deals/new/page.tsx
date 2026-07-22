import { Card, Field, PageHeader, SelectField, SubmitButton, TextArea } from "@/components/ui";
import { createDeal } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { TASK_PRIORITIES } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewDealPage() {
  const user = await requireUser();
  const [companies, contacts, users, pipelines] = await Promise.all([
    prisma.company.findMany({ where: { organizationId: user.organizationId, deletedAt: null }, orderBy: { name: "asc" } }),
    prisma.contact.findMany({ where: { organizationId: user.organizationId, deletedAt: null }, orderBy: { lastName: "asc" } }),
    prisma.user.findMany({ where: { organizationId: user.organizationId, active: true }, orderBy: { name: "asc" } }),
    prisma.pipeline.findMany({
      where: { organizationId: user.organizationId },
      include: { stages: { orderBy: { position: "asc" } } },
    }),
  ]);
  const defaultPipeline = pipelines.find((p) => p.isDefault) ?? pipelines[0];

  return (
    <div className="max-w-2xl">
      <PageHeader title="New deal" description="Add an opportunity to the sales pipeline." />
      <Card className="p-6">
        <form action={createDeal} className="space-y-4">
          <Field label="Deal name" name="name" required placeholder="Automation platform rollout" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Value (GBP)" name="value" type="number" defaultValue={0} />
            <Field label="Probability (%)" name="probability" type="number" defaultValue={defaultPipeline?.stages[0]?.probability ?? 10} />
            <SelectField
              label="Stage"
              name="stageId"
              defaultValue={defaultPipeline?.stages[0]?.id}
              options={(defaultPipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
            />
            <input type="hidden" name="pipelineId" value={defaultPipeline?.id ?? ""} />
            <SelectField label="Priority" name="priority" defaultValue="medium" options={TASK_PRIORITIES.map((p) => ({ value: p.id, label: p.label }))} />
            <Field label="Expected close" name="expectedClose" type="date" />
            <SelectField label="Owner" name="ownerId" defaultValue={user.id} options={users.map((u) => ({ value: u.id, label: u.name }))} />
            <SelectField label="Company" name="companyId" emptyLabel="None" options={companies.map((c) => ({ value: c.id, label: c.name }))} />
            <SelectField label="Primary contact" name="contactId" emptyLabel="None" options={contacts.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} />
          </div>
          <Field label="Products / services" name="products" placeholder="CRM, automation, AI assistant" />
          <Field label="Next action" name="nextAction" />
          <TextArea label="Notes" name="notes" />
          <div className="flex justify-end"><SubmitButton>Create deal</SubmitButton></div>
        </form>
      </Card>
    </div>
  );
}
