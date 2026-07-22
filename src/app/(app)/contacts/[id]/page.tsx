import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  ButtonLink,
  Card,
  Field,
  PageHeader,
  SelectField,
  SubmitButton,
  TextArea,
} from "@/components/ui";
import {
  createNote,
  createTask,
  deleteContact,
  logCommunication,
  updateContact,
} from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { LEAD_SOURCES, formatCurrency, formatDateTime } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const [contact, companies] = await Promise.all([
    prisma.contact.findFirst({
      where: { id, organizationId: user.organizationId, deletedAt: null },
      include: {
        company: true,
        deals: { include: { deal: { include: { stage: true } } } },
        communications: { orderBy: { occurredAt: "desc" }, take: 15 },
        noteRecords: { orderBy: { createdAt: "desc" }, take: 10 },
        tasks: { where: { deletedAt: null }, orderBy: { dueDate: "asc" }, take: 10 },
        activities: { orderBy: { createdAt: "desc" }, take: 15 },
        documents: { where: { deletedAt: null }, take: 8 },
        meetings: { include: { meeting: true }, take: 8 },
      },
    }),
    prisma.company.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      orderBy: { name: "asc" },
    }),
  ]);
  if (!contact) notFound();

  const timeline = [
    ...contact.activities.map((a) => ({
      id: a.id,
      at: a.createdAt,
      title: a.title,
      kind: a.type,
    })),
    ...contact.communications.map((c) => ({
      id: c.id,
      at: c.occurredAt,
      title: c.subject,
      kind: c.type,
    })),
    ...contact.noteRecords.map((n) => ({
      id: n.id,
      at: n.createdAt,
      title: n.content.slice(0, 80),
      kind: "note",
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <div>
      <PageHeader
        title={`${contact.firstName} ${contact.lastName}`}
        description={contact.jobTitle ?? contact.email ?? "Contact profile"}
        actions={
          <>
            <ButtonLink href="/contacts" variant="secondary">Back</ButtonLink>
            {contact.email ? (
              <a className="btn btn-secondary" href={`mailto:${contact.email}`}>Send email</a>
            ) : null}
            {contact.mobile ? (
              <a className="btn btn-secondary" href={`tel:${contact.mobile}`}>Call</a>
            ) : null}
            <form action={deleteContact}>
              <input type="hidden" name="id" value={contact.id} />
              <SubmitButton variant="danger">Delete</SubmitButton>
            </form>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <a className="btn btn-secondary" href="#log">Log call</a>
        <a className="btn btn-secondary" href="#note">Add note</a>
        <a className="btn btn-secondary" href="#task">Create task</a>
        <ButtonLink href={`/calendar?new=1&contactId=${contact.id}`} variant="secondary">Book meeting</ButtonLink>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Profile</h2>
          <form action={updateContact} className="space-y-4">
            <input type="hidden" name="id" value={contact.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" name="firstName" required defaultValue={contact.firstName} />
              <Field label="Last name" name="lastName" required defaultValue={contact.lastName} />
              <Field label="Job title" name="jobTitle" defaultValue={contact.jobTitle} />
              <Field label="Email" name="email" type="email" defaultValue={contact.email} />
              <Field label="Mobile" name="mobile" defaultValue={contact.mobile} />
              <Field label="Office number" name="officePhone" defaultValue={contact.officePhone} />
              <Field label="LinkedIn" name="linkedin" defaultValue={contact.linkedin} />
              <Field label="Website" name="website" defaultValue={contact.website} />
              <SelectField label="Company" name="companyId" emptyLabel="None" defaultValue={contact.companyId} options={companies.map((c) => ({ value: c.id, label: c.name }))} />
              <SelectField label="Lead source" name="leadSource" emptyLabel="Select" defaultValue={contact.leadSource} options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))} />
            </div>
            <Field label="Address" name="address" defaultValue={contact.address} />
            <TextArea label="Notes" name="notes" defaultValue={contact.notes} />
            <div className="flex justify-end"><SubmitButton>Save changes</SubmitButton></div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-semibold">Deals</h3>
            <div className="mt-3 space-y-2">
              {contact.deals.map(({ deal }) => (
                <Link key={deal.id} href={`/deals/${deal.id}`} className="block rounded-xl border border-[var(--border)] px-3 py-2 text-sm hover:bg-sky-500/5">
                  <div className="font-medium">{deal.name}</div>
                  <div className="text-xs text-slate-500">
                    {formatCurrency(deal.value)} · {deal.stage.name}
                  </div>
                </Link>
              ))}
              {contact.deals.length === 0 ? <p className="text-sm text-slate-500">No linked deals.</p> : null}
            </div>
          </Card>

          <Card className="p-5" id="log">
            <h3 className="mb-3 font-semibold">Log communication</h3>
            <form action={logCommunication} className="space-y-3">
              <input type="hidden" name="contactId" value={contact.id} />
              <input type="hidden" name="companyId" value={contact.companyId ?? ""} />
              <input type="hidden" name="returnTo" value={`/contacts/${contact.id}`} />
              <SelectField label="Type" name="type" defaultValue="call" options={[
                { value: "call", label: "Call" },
                { value: "email", label: "Email" },
                { value: "sms", label: "SMS" },
                { value: "zoom", label: "Zoom" },
                { value: "note", label: "Note" },
              ]} />
              <Field label="Subject" name="subject" required />
              <TextArea label="Details" name="body" rows={2} />
              <SubmitButton variant="secondary">Save log</SubmitButton>
            </form>
          </Card>

          <Card className="p-5" id="note">
            <h3 className="mb-3 font-semibold">Add note</h3>
            <form action={createNote} className="space-y-3">
              <input type="hidden" name="contactId" value={contact.id} />
              <input type="hidden" name="companyId" value={contact.companyId ?? ""} />
              <input type="hidden" name="returnTo" value={`/contacts/${contact.id}`} />
              <TextArea label="Note" name="content" required rows={3} />
              <SubmitButton variant="secondary">Add note</SubmitButton>
            </form>
          </Card>

          <Card className="p-5" id="task">
            <h3 className="mb-3 font-semibold">Create task</h3>
            <form action={createTask} className="space-y-3">
              <input type="hidden" name="contactId" value={contact.id} />
              <input type="hidden" name="companyId" value={contact.companyId ?? ""} />
              <input type="hidden" name="returnTo" value={`/contacts/${contact.id}`} />
              <Field label="Title" name="title" required />
              <Field label="Due date" name="dueDate" type="date" />
              <SubmitButton variant="secondary">Create task</SubmitButton>
            </form>
          </Card>
        </div>
      </div>

      <Card className="mt-6 p-5">
        <h2 className="mb-4 font-semibold">Activity timeline</h2>
        <div className="space-y-3">
          {timeline.map((item) => (
            <div key={`${item.kind}-${item.id}`} className="flex gap-3 border-l-2 border-sky-500/30 pl-4">
              <div>
                <div className="text-sm text-slate-100">{item.title}</div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                  <Badge tone="muted">{item.kind}</Badge>
                  {formatDateTime(item.at)}
                </div>
              </div>
            </div>
          ))}
          {timeline.length === 0 ? (
            <p className="text-sm text-slate-500">No interactions logged yet.</p>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
