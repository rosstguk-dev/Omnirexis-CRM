import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  Field,
  PageHeader,
  SelectField,
  SubmitButton,
  TextArea,
} from "@/components/ui";
import { createDocument } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { DOC_TYPES, formatDate, labelOf } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; type?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;

  const [docs, contacts, companies, deals] = await Promise.all([
    prisma.document.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      include: { contact: true, company: true, deal: true, uploadedBy: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.contact.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      orderBy: { lastName: "asc" },
    }),
    prisma.company.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      orderBy: { name: "asc" },
    }),
    prisma.deal.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Proposals, contracts, discovery notes and files — linked to CRM records."
        actions={<ButtonLink href="/documents?new=1">Add document</ButtonLink>}
      />

      <Card className="mb-4 p-4 text-sm text-slate-400">
        Future-ready: digital signatures, proposal templates, quote generation, PDF export and version history.
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {(sp.new || docs.length === 0) && (
          <Card className="p-5 h-fit">
            <h3 className="mb-3 font-semibold">Add document</h3>
            <form action={createDocument} className="space-y-3">
              <Field label="Name" name="name" required placeholder="Discovery summary — Northwind" />
              <SelectField
                label="Type"
                name="type"
                defaultValue={sp.type || "file"}
                options={DOC_TYPES.map((t) => ({ value: t.id, label: t.label }))}
              />
              <Field label="URL / path placeholder" name="url" placeholder="/files/proposal.pdf" />
              <SelectField label="Contact" name="contactId" emptyLabel="None" options={contacts.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} />
              <SelectField label="Company" name="companyId" emptyLabel="None" options={companies.map((c) => ({ value: c.id, label: c.name }))} />
              <SelectField label="Deal" name="dealId" emptyLabel="None" options={deals.map((d) => ({ value: d.id, label: d.name }))} />
              <TextArea label="Notes" name="notes" rows={2} />
              <SubmitButton>Save document</SubmitButton>
            </form>
          </Card>
        )}

        <div className={sp.new || docs.length === 0 ? "lg:col-span-2" : "lg:col-span-3"}>
          {docs.length === 0 ? (
            <EmptyState title="No documents" description="Add proposals, contracts or discovery notes." />
          ) : (
            <Card className="table-wrap overflow-hidden">
              <table className="data">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Linked</th>
                    <th>Version</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {docs.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <div className="font-medium text-slate-100">{d.name}</div>
                        {d.url ? <div className="text-xs text-slate-500">{d.url}</div> : null}
                      </td>
                      <td><Badge>{labelOf(DOC_TYPES, d.type)}</Badge></td>
                      <td className="text-slate-400 text-sm">
                        {[d.company?.name, d.contact ? `${d.contact.firstName} ${d.contact.lastName}` : null, d.deal?.name]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </td>
                      <td>v{d.version}</td>
                      <td className="text-slate-400">{formatDate(d.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
