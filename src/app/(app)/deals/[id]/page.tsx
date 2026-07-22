import { notFound } from "next/navigation";
import {
  ButtonLink,
  Card,
  Field,
  PageHeader,
  SelectField,
  SubmitButton,
  TextArea,
} from "@/components/ui";
import {
  createTask,
  deleteDeal,
  logCommunication,
  updateDeal,
} from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { TASK_PRIORITIES, formatDateTime } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const [deal, companies, users] = await Promise.all([
    prisma.deal.findFirst({
      where: { id, organizationId: user.organizationId, deletedAt: null },
      include: {
        stage: true,
        pipeline: { include: { stages: { orderBy: { position: "asc" } } } },
        company: true,
        owner: true,
        contacts: { include: { contact: true } },
        activities: { orderBy: { createdAt: "desc" }, take: 12 },
        tasks: { where: { deletedAt: null }, take: 8 },
        documents: { where: { deletedAt: null }, take: 6 },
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
  if (!deal) notFound();

  return (
    <div>
      <PageHeader
        title={deal.name}
        description={`${deal.stage.name} · ${deal.company?.name ?? "No company"}`}
        actions={
          <>
            <ButtonLink href="/deals" variant="secondary">Back</ButtonLink>
            <ButtonLink href="/pipeline" variant="secondary">Pipeline</ButtonLink>
            <form action={deleteDeal}>
              <input type="hidden" name="id" value={deal.id} />
              <SubmitButton variant="danger">Delete</SubmitButton>
            </form>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <form action={updateDeal} className="space-y-4">
            <input type="hidden" name="id" value={deal.id} />
            <Field label="Deal name" name="name" required defaultValue={deal.name} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Value" name="value" type="number" defaultValue={deal.value} />
              <Field label="Probability" name="probability" type="number" defaultValue={deal.probability} />
              <SelectField
                label="Stage"
                name="stageId"
                defaultValue={deal.stageId}
                options={deal.pipeline.stages.map((s) => ({ value: s.id, label: s.name }))}
              />
              <SelectField
                label="Priority"
                name="priority"
                defaultValue={deal.priority}
                options={TASK_PRIORITIES.map((p) => ({ value: p.id, label: p.label }))}
              />
              <Field label="Expected close" name="expectedClose" type="date" defaultValue={deal.expectedClose?.toISOString().slice(0, 10)} />
              <SelectField label="Owner" name="ownerId" emptyLabel="Unassigned" defaultValue={deal.ownerId} options={users.map((u) => ({ value: u.id, label: u.name }))} />
              <SelectField label="Company" name="companyId" emptyLabel="None" defaultValue={deal.companyId} options={companies.map((c) => ({ value: c.id, label: c.name }))} />
            </div>
            <Field label="Products / services" name="products" defaultValue={deal.products} />
            <Field label="Next action" name="nextAction" defaultValue={deal.nextAction} />
            <TextArea label="Notes" name="notes" defaultValue={deal.notes} />
            <div className="flex justify-end"><SubmitButton>Save deal</SubmitButton></div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-semibold">Linked contacts</h3>
            <div className="mt-3 space-y-2 text-sm">
              {deal.contacts.map(({ contact, role }) => (
                <div key={contact.id}>
                  <a href={`/contacts/${contact.id}`} className="text-sky-300 hover:underline">
                    {contact.firstName} {contact.lastName}
                  </a>
                  <div className="text-xs text-slate-500">{role ?? contact.jobTitle ?? "—"}</div>
                </div>
              ))}
              {deal.contacts.length === 0 ? <p className="text-slate-500">No contacts linked.</p> : null}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 font-semibold">Log activity</h3>
            <form action={logCommunication} className="space-y-3">
              <input type="hidden" name="dealId" value={deal.id} />
              <input type="hidden" name="companyId" value={deal.companyId ?? ""} />
              <input type="hidden" name="returnTo" value={`/deals/${deal.id}`} />
              <SelectField label="Type" name="type" defaultValue="note" options={[
                { value: "note", label: "Note" },
                { value: "call", label: "Call" },
                { value: "email", label: "Email" },
                { value: "meeting", label: "Meeting" },
                { value: "zoom", label: "Zoom" },
              ]} />
              <Field label="Subject" name="subject" required />
              <TextArea label="Details" name="body" rows={2} />
              <SubmitButton variant="secondary">Log</SubmitButton>
            </form>
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 font-semibold">Task</h3>
            <form action={createTask} className="space-y-3">
              <input type="hidden" name="dealId" value={deal.id} />
              <input type="hidden" name="companyId" value={deal.companyId ?? ""} />
              <input type="hidden" name="returnTo" value={`/deals/${deal.id}`} />
              <Field label="Title" name="title" required />
              <Field label="Due date" name="dueDate" type="date" />
              <SubmitButton variant="secondary">Create task</SubmitButton>
            </form>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold">History</h3>
            <div className="mt-3 space-y-2">
              {deal.activities.map((a) => (
                <div key={a.id} className="text-sm">
                  <div className="text-slate-200">{a.title}</div>
                  <div className="text-xs text-slate-500">{formatDateTime(a.createdAt)}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
