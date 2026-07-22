import {
  AiCallout,
  Badge,
  ButtonLink,
  Card,
  Field,
  PageHeader,
  SelectField,
  SubmitButton,
  TextArea,
} from "@/components/ui";
import { createMeeting } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; contactId?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;

  const [meetings, contacts, companies, deals] = await Promise.all([
    prisma.meeting.findMany({
      where: { organizationId: user.organizationId, deletedAt: null },
      include: { company: true, deal: true, owner: true, attendees: { include: { contact: true } } },
      orderBy: { startAt: "asc" },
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

  const upcoming = meetings.filter((m) => m.startAt >= new Date());
  const past = meetings.filter((m) => m.startAt < new Date()).slice(-8).reverse();

  return (
    <div>
      <PageHeader
        title="Calendar"
        description="Designed around Microsoft Outlook Calendar and Zoom meetings."
        actions={<ButtonLink href="/calendar?new=1">Book meeting</ButtonLink>}
      />

      <div className="mb-4 grid gap-3 lg:grid-cols-3">
        <AiCallout title="Primary calendar" kind="confirmed">
          Outlook is the planned business calendar source of truth.
        </AiCallout>
        <AiCallout title="Virtual meetings" kind="confirmed">
          Zoom is the exclusive virtual meeting platform for Omnirexis CRM.
        </AiCallout>
        <AiCallout title="Integration status" kind="assumption">
          UI and data model are ready. Live Outlook/Zoom credentials are not connected in this build.
        </AiCallout>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {(sp.new || true) && (
          <Card className="p-5 h-fit lg:col-span-1">
            <h3 className="mb-3 font-semibold">Book meeting</h3>
            <form action={createMeeting} className="space-y-3">
              <Field label="Title" name="title" required placeholder="Discovery call" />
              <Field label="Start" name="startAt" type="datetime-local" required />
              <Field label="End" name="endAt" type="datetime-local" />
              <SelectField
                label="Type"
                name="meetingType"
                defaultValue="zoom"
                options={[
                  { value: "zoom", label: "Zoom" },
                  { value: "in_person", label: "In person" },
                  { value: "phone", label: "Phone" },
                  { value: "other", label: "Other" },
                ]}
              />
              <Field label="Zoom link" name="zoomLink" placeholder="https://zoom.us/j/… (ready for integration)" />
              <Field label="Location" name="location" />
              <SelectField
                label="Contact"
                name="contactId"
                emptyLabel="None"
                defaultValue={sp.contactId ?? ""}
                options={contacts.map((c) => ({
                  value: c.id,
                  label: `${c.firstName} ${c.lastName}`,
                }))}
              />
              <SelectField
                label="Company"
                name="companyId"
                emptyLabel="None"
                options={companies.map((c) => ({ value: c.id, label: c.name }))}
              />
              <SelectField
                label="Deal"
                name="dealId"
                emptyLabel="None"
                options={deals.map((d) => ({ value: d.id, label: d.name }))}
              />
              <TextArea label="Agenda / notes" name="description" rows={2} />
              <SubmitButton>Create meeting</SubmitButton>
            </form>
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-black/20 p-3 text-xs text-slate-500">
              Future: Outlook event sync, Zoom auto-links, transcripts, summaries and auto follow-up tasks.
            </div>
          </Card>
        )}

        <div className="space-y-4 lg:col-span-2">
          <Card className="p-5">
            <h3 className="mb-3 font-semibold">Upcoming</h3>
            <div className="space-y-3">
              {upcoming.map((m) => (
                <div key={m.id} className="rounded-xl border border-[var(--border)] p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-100">{m.title}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatDateTime(m.startAt)} → {formatDateTime(m.endAt)}
                      </div>
                    </div>
                    <Badge>{m.meetingType === "zoom" ? "Zoom" : m.meetingType}</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">
                    <span>{m.company?.name ?? "No company"}</span>
                    <span>{m.owner?.name ?? "No owner"}</span>
                    {m.zoomLink ? (
                      <a href={m.zoomLink} className="text-sky-300 hover:underline" target="_blank" rel="noreferrer">
                        Zoom link
                      </a>
                    ) : null}
                  </div>
                  {m.attendees.length ? (
                    <div className="mt-2 text-xs text-slate-500">
                      Attendees:{" "}
                      {m.attendees
                        .map((a) =>
                          a.contact
                            ? `${a.contact.firstName} ${a.contact.lastName}`
                            : a.name || a.email,
                        )
                        .join(", ")}
                    </div>
                  ) : null}
                </div>
              ))}
              {upcoming.length === 0 ? (
                <p className="text-sm text-slate-500">No upcoming meetings.</p>
              ) : null}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 font-semibold">Recent / past</h3>
            <div className="space-y-2">
              {past.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-2 text-sm last:border-0">
                  <div>
                    <div className="text-slate-200">{m.title}</div>
                    <div className="text-xs text-slate-500">{formatDateTime(m.startAt)}</div>
                  </div>
                  <span className="text-xs text-slate-500">{m.outcome ?? "No outcome logged"}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
