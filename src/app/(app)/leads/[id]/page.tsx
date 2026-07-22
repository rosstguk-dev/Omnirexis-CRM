import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ButtonLink,
  Card,
  Field,
  PageHeader,
  SelectField,
  SubmitButton,
  TextArea,
  AiCallout,
} from "@/components/ui";
import { convertLead, deleteLead, updateLead, createTask, logCommunication } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { LEAD_SOURCES, LEAD_STATUSES } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const [lead, companies, users] = await Promise.all([
    prisma.lead.findFirst({
      where: { id, organizationId: user.organizationId, deletedAt: null },
      include: {
        owner: true,
        company: true,
        activities: { orderBy: { createdAt: "desc" }, take: 12 },
        tasks: { where: { deletedAt: null }, orderBy: { dueDate: "asc" }, take: 8 },
      },
    }),
    prisma.company.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { organizationId: user.organizationId, active: true },
      orderBy: { name: "asc" },
    }),
  ]);
  if (!lead) notFound();

  return (
    <div>
      <PageHeader
        title={`${lead.firstName} ${lead.lastName}`}
        description={lead.companyName ?? lead.email ?? "Lead record"}
        actions={
          <>
            <ButtonLink href="/leads" variant="secondary">Back</ButtonLink>
            {!lead.convertedContactId ? (
              <form action={convertLead}>
                <input type="hidden" name="id" value={lead.id} />
                <SubmitButton>Convert lead</SubmitButton>
              </form>
            ) : (
              <ButtonLink href={`/contacts/${lead.convertedContactId}`}>View contact</ButtonLink>
            )}
            <form action={deleteLead}>
              <input type="hidden" name="id" value={lead.id} />
              <SubmitButton variant="danger">Delete</SubmitButton>
            </form>
          </>
        }
      />

      <div className="mb-4 grid gap-3 lg:grid-cols-3">
        <AiCallout title="Lead score" kind="confirmed">
          Current score {lead.score}/100 stored on the lead record.
        </AiCallout>
        <AiCallout title="Suggested next action" kind="recommendation">
          {lead.nextFollowUpAt
            ? "Keep the scheduled follow-up, then log the outcome on Communications."
            : "Set a next follow-up date and book a Zoom discovery if score ≥ 60."}
        </AiCallout>
        <AiCallout title="Conversion" kind="assumption">
          Convert creates contact + optional deal without duplicating fields.
        </AiCallout>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Edit lead</h2>
          <form action={updateLead} className="space-y-4">
            <input type="hidden" name="id" value={lead.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" name="firstName" required defaultValue={lead.firstName} />
              <Field label="Last name" name="lastName" required defaultValue={lead.lastName} />
              <Field label="Email" name="email" type="email" defaultValue={lead.email} />
              <Field label="Phone" name="phone" defaultValue={lead.phone} />
              <Field label="Job title" name="title" defaultValue={lead.title} />
              <Field label="Company name" name="companyName" defaultValue={lead.companyName} />
              <Field label="Website" name="website" defaultValue={lead.website} />
              <Field label="Estimated value" name="estimatedValue" type="number" defaultValue={lead.estimatedValue} />
              <Field label="Lead score" name="score" type="number" defaultValue={lead.score} />
              <SelectField label="Status" name="status" defaultValue={lead.status} options={LEAD_STATUSES.map((s) => ({ value: s.id, label: s.label }))} />
              <SelectField label="Source" name="source" emptyLabel="Select" defaultValue={lead.source} options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))} />
              <SelectField label="Owner" name="ownerId" emptyLabel="Unassigned" defaultValue={lead.ownerId} options={users.map((u) => ({ value: u.id, label: u.name }))} />
              <SelectField label="Company" name="companyId" emptyLabel="None" defaultValue={lead.companyId} options={companies.map((c) => ({ value: c.id, label: c.name }))} />
              <Field label="Next follow-up" name="nextFollowUpAt" type="date" defaultValue={lead.nextFollowUpAt?.toISOString().slice(0, 10)} />
            </div>
            <TextArea label="Notes" name="notes" defaultValue={lead.notes} />
            <div className="flex justify-end"><SubmitButton>Save changes</SubmitButton></div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="mb-3 font-semibold">Quick log</h3>
            <form action={logCommunication} className="space-y-3">
              <input type="hidden" name="returnTo" value={`/leads/${lead.id}`} />
              <input type="hidden" name="type" value="call" />
              <Field label="Subject" name="subject" required defaultValue={`Call with ${lead.firstName}`} />
              <TextArea label="Notes" name="body" rows={2} />
              <SubmitButton variant="secondary">Log call</SubmitButton>
            </form>
            <form action={createTask} className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
              <input type="hidden" name="returnTo" value={`/leads/${lead.id}`} />
              <input type="hidden" name="leadId" value={lead.id} />
              <Field label="Follow-up task" name="title" required defaultValue={`Follow up ${lead.firstName}`} />
              <Field label="Due date" name="dueDate" type="date" />
              <input type="hidden" name="type" value="follow_up" />
              <SubmitButton variant="secondary">Create task</SubmitButton>
            </form>
          </Card>

          <Card className="p-5">
            <h3 className="font-semibold">Activity timeline</h3>
            <div className="mt-3 space-y-3">
              {lead.activities.map((a) => (
                <div key={a.id} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm">
                  <div className="font-medium text-slate-100">{a.title}</div>
                  <div className="text-xs text-slate-500">{a.createdAt.toLocaleString("en-GB")}</div>
                </div>
              ))}
              {lead.activities.length === 0 ? (
                <p className="text-sm text-slate-500">No activity yet.</p>
              ) : null}
            </div>
          </Card>

          {lead.company ? (
            <Card className="p-5 text-sm">
              Linked company:{" "}
              <Link href={`/companies/${lead.company.id}`} className="text-sky-300 hover:underline">
                {lead.company.name}
              </Link>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
