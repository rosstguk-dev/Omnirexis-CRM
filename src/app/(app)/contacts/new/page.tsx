import { Card, Field, PageHeader, SelectField, SubmitButton, TextArea } from "@/components/ui";
import { createContact } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { LEAD_SOURCES } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewContactPage() {
  const user = await requireUser();
  const companies = await prisma.company.findMany({
    where: { organizationId: user.organizationId, deletedAt: null },
    orderBy: { name: "asc" },
  });

  return (
    <div className="max-w-2xl">
      <PageHeader title="New contact" description="Add a person to Omnirexis CRM." />
      <Card className="p-6">
        <form action={createContact} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" name="firstName" required />
            <Field label="Last name" name="lastName" required />
            <Field label="Job title" name="jobTitle" />
            <Field label="Email" name="email" type="email" />
            <Field label="Mobile" name="mobile" />
            <Field label="Office number" name="officePhone" />
            <Field label="LinkedIn" name="linkedin" placeholder="https://linkedin.com/in/…" />
            <Field label="Website" name="website" />
            <SelectField label="Company" name="companyId" emptyLabel="No company" options={companies.map((c) => ({ value: c.id, label: c.name }))} />
            <SelectField label="Lead source" name="leadSource" emptyLabel="Select" options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))} />
          </div>
          <Field label="Address" name="address" />
          <TextArea label="Notes" name="notes" />
          <div className="flex justify-end"><SubmitButton>Create contact</SubmitButton></div>
        </form>
      </Card>
    </div>
  );
}
