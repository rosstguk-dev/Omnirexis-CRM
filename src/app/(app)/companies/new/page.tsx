import { Card, Field, PageHeader, SubmitButton, TextArea } from "@/components/ui";
import { createCompany } from "@/lib/actions/crm";

export default function NewCompanyPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="New company" description="Create an account with Omnirexis opportunity fields." />
      <Card className="p-6">
        <form action={createCompany} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name" name="name" required />
            <Field label="Website" name="website" />
            <Field label="Industry" name="industry" />
            <Field label="Company size" name="size" placeholder="e.g. 20-50" />
            <Field label="Estimated revenue" name="estimatedRevenue" type="number" />
            <Field label="Phone" name="phone" />
            <Field label="City" name="city" />
            <Field label="Country" name="country" defaultValue="United Kingdom" />
          </div>
          <Field label="Address" name="address" />
          <TextArea label="Notes" name="notes" />
          <div className="flex justify-end"><SubmitButton>Create company</SubmitButton></div>
        </form>
      </Card>
    </div>
  );
}
