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
import { createTask, deleteTask, toggleTask } from "@/lib/actions/crm";
import { requireUser } from "@/lib/auth";
import {
  TASK_PRIORITIES,
  TASK_TYPES,
  formatDate,
  labelOf,
} from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; new?: string }>;
}) {
  const user = await requireUser();
  const { view = "today", new: showNew } = await searchParams;
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const base = {
    organizationId: user.organizationId,
    deletedAt: null as Date | null,
  };

  let where: Record<string, unknown> = { ...base };
  if (view === "today") {
    where = { ...base, status: "open", dueDate: { gte: start, lte: end } };
  } else if (view === "upcoming") {
    where = { ...base, status: "open", dueDate: { gt: end } };
  } else if (view === "overdue") {
    where = { ...base, status: "open", dueDate: { lt: start } };
  } else if (view === "completed") {
    where = { ...base, status: "completed" };
  } else {
    where = { ...base, status: "open" };
  }

  const [tasks, contacts, companies, deals, users] = await Promise.all([
    prisma.task.findMany({
      where,
      include: { assignee: true, contact: true, company: true, deal: true },
      orderBy: [{ dueDate: "asc" }, { priority: "desc" }],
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
    prisma.user.findMany({
      where: { organizationId: user.organizationId, active: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const views = [
    { id: "today", label: "Today" },
    { id: "upcoming", label: "Upcoming" },
    { id: "overdue", label: "Overdue" },
    { id: "completed", label: "Completed" },
    { id: "all", label: "All open" },
    { id: "calendar", label: "Calendar view" },
  ];

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Calls, follow-ups and admin work linked to your pipeline."
        actions={<ButtonLink href="/tasks?new=1">New task</ButtonLink>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {views.map((v) => (
          <ButtonLink
            key={v.id}
            href={`/tasks?view=${v.id}`}
            variant={view === v.id ? "primary" : "secondary"}
          >
            {v.label}
          </ButtonLink>
        ))}
      </div>

      {view === "calendar" ? (
        <Card className="p-5">
          <h3 className="mb-3 font-semibold">Calendar view</h3>
          <p className="mb-4 text-sm text-slate-400">
            Task due dates grouped for the next 14 days. Full Outlook sync is prepared in Settings.
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 14 }).map((_, i) => {
              const day = new Date(start);
              day.setDate(day.getDate() + i);
              const dayEnd = new Date(day);
              dayEnd.setHours(23, 59, 59, 999);
              const dayTasks = tasks.filter(
                (t) => t.dueDate && t.dueDate >= day && t.dueDate <= dayEnd,
              );
              return (
                <div key={i} className="rounded-xl border border-[var(--border)] bg-black/20 p-3">
                  <div className="text-xs font-semibold text-slate-300">
                    {day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
                  </div>
                  <div className="mt-2 space-y-1">
                    {dayTasks.map((t) => (
                      <div key={t.id} className="text-xs text-slate-400">
                        {t.title}
                      </div>
                    ))}
                    {dayTasks.length === 0 ? (
                      <div className="text-xs text-slate-600">—</div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {(showNew || view !== "calendar") && (
        <div className={`grid gap-6 ${showNew ? "lg:grid-cols-3" : ""} ${view === "calendar" ? "mt-4" : ""}`}>
          {showNew ? (
            <Card className="p-5 h-fit">
              <h3 className="mb-3 font-semibold">New task</h3>
              <form action={createTask} className="space-y-3">
                <Field label="Title" name="title" required />
                <TextArea label="Description" name="description" rows={2} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Due date" name="dueDate" type="date" />
                  <Field label="Due time" name="dueTime" type="time" />
                </div>
                <SelectField label="Type" name="type" defaultValue="follow_up" options={TASK_TYPES.map((t) => ({ value: t.id, label: t.label }))} />
                <SelectField label="Priority" name="priority" defaultValue="medium" options={TASK_PRIORITIES.map((p) => ({ value: p.id, label: p.label }))} />
                <SelectField label="Assignee" name="assigneeId" defaultValue={user.id} options={users.map((u) => ({ value: u.id, label: u.name }))} />
                <SelectField label="Contact" name="contactId" emptyLabel="None" options={contacts.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }))} />
                <SelectField label="Company" name="companyId" emptyLabel="None" options={companies.map((c) => ({ value: c.id, label: c.name }))} />
                <SelectField label="Deal" name="dealId" emptyLabel="None" options={deals.map((d) => ({ value: d.id, label: d.name }))} />
                <SubmitButton>Create task</SubmitButton>
              </form>
            </Card>
          ) : null}

          {view !== "calendar" ? (
            <div className={showNew ? "lg:col-span-2" : ""}>
              {tasks.length === 0 ? (
                <EmptyState
                  title="No tasks in this view"
                  description="Create a follow-up or switch views."
                  action={<ButtonLink href="/tasks?new=1">New task</ButtonLink>}
                />
              ) : (
                <Card className="divide-y divide-[var(--border)] overflow-hidden">
                  {tasks.map((task) => (
                    <div key={task.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="font-medium text-slate-100">{task.title}</div>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500">
                          <Badge tone={task.status === "completed" ? "success" : "default"}>
                            {labelOf(TASK_TYPES, task.type)}
                          </Badge>
                          <span className="capitalize">{task.priority}</span>
                          <span>Due {formatDate(task.dueDate)}{task.dueTime ? ` ${task.dueTime}` : ""}</span>
                          <span>{task.assignee?.name ?? "Unassigned"}</span>
                          {task.contact ? <span>{task.contact.firstName} {task.contact.lastName}</span> : null}
                          {task.deal ? <span>{task.deal.name}</span> : null}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <form action={toggleTask}>
                          <input type="hidden" name="id" value={task.id} />
                          <SubmitButton variant="secondary">
                            {task.status === "completed" ? "Reopen" : "Complete"}
                          </SubmitButton>
                        </form>
                        <form action={deleteTask}>
                          <input type="hidden" name="id" value={task.id} />
                          <SubmitButton variant="danger">Delete</SubmitButton>
                        </form>
                      </div>
                    </div>
                  ))}
                </Card>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
