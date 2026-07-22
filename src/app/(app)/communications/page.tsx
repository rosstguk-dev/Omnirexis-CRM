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
import { createNote, logCommunication } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { COMM_TYPES, formatDateTime, labelOf } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CommunicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;

  const [comms, contacts, companies, deals] = await Promise.all([
    prisma.communication.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      include: { contact: true, company: true, deal: true },
      orderBy: { occurredAt: "desc" },
      take: 100,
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
        title="Communications"
        description="Unified history for emails, calls, Zoom meetings, SMS and notes. Nothing is sent live without an explicit user action."
        actions={
          <>
            <ButtonLink href="/communications?new=email">Log email</ButtonLink>
            <ButtonLink href="/communications?new=call" variant="secondary">Log call</ButtonLink>
            <ButtonLink href="/communications?new=note" variant="secondary">Add note</ButtonLink>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { href: "/communications?new=email", label: "Send email*" },
          { href: "/communications?new=call", label: "Log call" },
          { href: "/communications?new=note", label: "Add note" },
          { href: "/calendar?new=1", label: "Book meeting" },
          { href: "/tasks?new=1", label: "Create task" },
          { href: "/documents?new=1", label: "Upload file" },
          { href: "/documents?new=1&type=proposal", label: "Create proposal" },
        ].map((a) => (
          <ButtonLink key={a.href + a.label} href={a.href} variant="secondary">
            {a.label}
          </ButtonLink>
        ))}
      </div>
      <p className="mb-4 text-xs text-slate-500">
        *Email compose logs a draft/record only — no messages leave this environment.
      </p>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 h-fit">
          <h3 className="mb-3 font-semibold">
            {sp.new === "note" ? "Add note" : "Log communication"}
          </h3>
          {sp.new === "note" ? (
            <form action={createNote} className="space-y-3">
              <input type="hidden" name="returnTo" value="/communications" />
              <TextArea label="Note" name="content" required rows={4} />
              <SelectField label="Contact" name="contactId" emptyLabel="None" options={contacts.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} />
              <SelectField label="Company" name="companyId" emptyLabel="None" options={companies.map((c) => ({ value: c.id, label: c.name }))} />
              <SelectField label="Deal" name="dealId" emptyLabel="None" options={deals.map((d) => ({ value: d.id, label: d.name }))} />
              <SubmitButton>Save note</SubmitButton>
            </form>
          ) : (
            <form action={logCommunication} className="space-y-3">
              <input type="hidden" name="returnTo" value="/communications" />
              <SelectField
                label="Type"
                name="type"
                defaultValue={sp.new === "call" ? "call" : sp.new === "email" ? "email" : "note"}
                options={COMM_TYPES.map((t) => ({ value: t.id, label: t.label }))}
              />
              <SelectField
                label="Direction"
                name="direction"
                defaultValue="outbound"
                options={[
                  { value: "outbound", label: "Outbound" },
                  { value: "inbound", label: "Inbound" },
                  { value: "internal", label: "Internal" },
                ]}
              />
              <Field label="Subject" name="subject" required />
              <TextArea label="Body" name="body" rows={4} />
              <Field label="Duration (seconds)" name="duration" type="number" />
              <SelectField label="Contact" name="contactId" emptyLabel="None" options={contacts.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} />
              <SelectField label="Company" name="companyId" emptyLabel="None" options={companies.map((c) => ({ value: c.id, label: c.name }))} />
              <SelectField label="Deal" name="dealId" emptyLabel="None" options={deals.map((d) => ({ value: d.id, label: d.name }))} />
              <SubmitButton>Save log</SubmitButton>
            </form>
          )}
        </Card>

        <div className="lg:col-span-2">
          {comms.length === 0 ? (
            <EmptyState
              title="No communications yet"
              description="Log a call, email or note to build history."
            />
          ) : (
            <Card className="divide-y divide-[var(--border)] overflow-hidden">
              {comms.map((c) => (
                <div key={c.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{labelOf(COMM_TYPES, c.type)}</Badge>
                    <span className="font-medium text-slate-100">{c.subject}</span>
                    <span className="text-xs text-slate-500">{formatDateTime(c.occurredAt)}</span>
                  </div>
                  {c.body ? <p className="mt-1 text-sm text-slate-400">{c.body}</p> : null}
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                    {c.contact ? (
                      <span>{c.contact.firstName} {c.contact.lastName}</span>
                    ) : null}
                    {c.company ? <span>{c.company.name}</span> : null}
                    {c.deal ? <span>{c.deal.name}</span> : null}
                    <span className="capitalize">{c.direction}</span>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
