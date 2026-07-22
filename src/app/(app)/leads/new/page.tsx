import {
  Card,
  Field,
  PageHeader,
  SelectField,
  SubmitButton,
  TextArea,
} from "@/components/ui";
import { createLead } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { LEAD_SOURCES, LEAD_STATUSES } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewLeadPage() {
  const user = await requireUser();
  const [companies, users] = await Promise.all([
    prisma.company.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { organizationId: user.organizationId, active: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="max-w-2xl">
      <PageHeader title="New lead" description="Create a lead in the local Omnirexis CRM." />
      <Card className="p-6">
        <form action={createLead} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" name="firstName" required />
            <Field label="Last name" name="lastName" required />
            <Field label="Email" name="email" type="email" />
            <Field label="Phone" name="phone" />
            <Field label="Job title" name="title" />
            <Field label="Company name" name="companyName" />
            <Field label="Website" name="website" />
            <Field label="Estimated value (GBP)" name="estimatedValue" type="number" defaultValue={0} />
            <Field label="Lead score" name="score" type="number" defaultValue={50} />
            <SelectField
              label="Status"
              name="status"
              defaultValue="new"
              options={LEAD_STATUSES.map((s) => ({ value: s.id, label: s.label }))}
            />
            <SelectField
              label="Source"
              name="source"
              emptyLabel="Select source"
              options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))}
            />
            <SelectField
              label="Owner"
              name="ownerId"
              defaultValue={user.id}
              options={users.map((u) => ({ value: u.id, label: u.name }))}
            />
            <SelectField
              label="Linked company"
              name="companyId"
              emptyLabel="None"
              options={companies.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Field label="Next follow-up" name="nextFollowUpAt" type="date" />
          </div>
          <TextArea label="Notes" name="notes" />
          <div className="flex justify-end">
            <SubmitButton>Create lead</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
