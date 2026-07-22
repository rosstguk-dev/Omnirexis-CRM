"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, canWrite } from "@/lib/auth";
import { prisma } from "@/lib/db";

function s(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}
function opt(fd: FormData, key: string) {
  const v = s(fd, key);
  return v ? v : null;
}
function num(fd: FormData, key: string, fallback = 0) {
  const n = Number(s(fd, key));
  return Number.isFinite(n) ? n : fallback;
}
function date(fd: FormData, key: string) {
  const v = s(fd, key);
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function guard() {
  const user = await requireUser();
  if (!canWrite(user.role)) throw new Error("You do not have permission to make changes.");
  return user;
}

async function log(
  orgId: string,
  userId: string,
  action: string,
  entityType?: string,
  entityId?: string,
  details?: string,
) {
  await prisma.auditLog.create({
    data: {
      organizationId: orgId,
      userId,
      action,
      entityType,
      entityId,
      details,
    },
  });
}

// —— Leads ——

export async function createLead(fd: FormData) {
  const user = await guard();
  const firstName = s(fd, "firstName");
  const lastName = s(fd, "lastName");
  if (!firstName || !lastName) throw new Error("Name is required");

  const lead = await prisma.lead.create({
    data: {
      organizationId: user.organizationId,
      firstName,
      lastName,
      title: opt(fd, "title"),
      email: opt(fd, "email"),
      phone: opt(fd, "phone"),
      website: opt(fd, "website"),
      companyName: opt(fd, "companyName"),
      companyId: opt(fd, "companyId"),
      status: s(fd, "status") || "new",
      source: opt(fd, "source"),
      score: num(fd, "score"),
      estimatedValue: num(fd, "estimatedValue"),
      ownerId: opt(fd, "ownerId") || user.id,
      nextFollowUpAt: date(fd, "nextFollowUpAt"),
      notes: opt(fd, "notes"),
    },
  });

  await prisma.activity.create({
    data: {
      organizationId: user.organizationId,
      userId: user.id,
      type: "lead_created",
      title: `Lead created: ${firstName} ${lastName}`,
      leadId: lead.id,
    },
  });

  await log(user.organizationId, user.id, "create", "lead", lead.id);
  revalidatePath("/leads");
  revalidatePath("/");
  redirect(`/leads/${lead.id}`);
}

export async function updateLead(fd: FormData) {
  const user = await guard();
  const id = s(fd, "id");
  await prisma.lead.update({
    where: { id },
    data: {
      firstName: s(fd, "firstName"),
      lastName: s(fd, "lastName"),
      title: opt(fd, "title"),
      email: opt(fd, "email"),
      phone: opt(fd, "phone"),
      website: opt(fd, "website"),
      companyName: opt(fd, "companyName"),
      companyId: opt(fd, "companyId"),
      status: s(fd, "status") || "new",
      source: opt(fd, "source"),
      score: num(fd, "score"),
      estimatedValue: num(fd, "estimatedValue"),
      ownerId: opt(fd, "ownerId"),
      nextFollowUpAt: date(fd, "nextFollowUpAt"),
      notes: opt(fd, "notes"),
    },
  });
  revalidatePath("/leads");
  revalidatePath(`/leads/${id}`);
  revalidatePath("/");
  redirect(`/leads/${id}`);
}

export async function convertLead(fd: FormData) {
  const user = await guard();
  const id = s(fd, "id");
  const lead = await prisma.lead.findFirst({
    where: { id, organizationId: user.organizationId },
  });
  if (!lead) throw new Error("Lead not found");
  if (lead.convertedContactId) redirect(`/contacts/${lead.convertedContactId}`);

  let companyId = lead.companyId;
  if (!companyId && lead.companyName) {
    const company = await prisma.company.create({
      data: {
        organizationId: user.organizationId,
        name: lead.companyName,
        website: lead.website,
      },
    });
    companyId = company.id;
  }

  const contact = await prisma.contact.create({
    data: {
      organizationId: user.organizationId,
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
      mobile: lead.phone,
      website: lead.website,
      jobTitle: lead.title,
      companyId,
      leadSource: lead.source,
      notes: lead.notes,
    },
  });

  const pipeline = await prisma.pipeline.findFirst({
    where: { organizationId: user.organizationId, isDefault: true },
    include: { stages: { orderBy: { position: "asc" } } },
  });

  let dealId: string | null = null;
  if (pipeline && pipeline.stages[0] && lead.estimatedValue > 0) {
    const deal = await prisma.deal.create({
      data: {
        organizationId: user.organizationId,
        name: `${lead.companyName || `${lead.firstName} ${lead.lastName}`} — opportunity`,
        value: lead.estimatedValue,
        probability: pipeline.stages[0].probability,
        pipelineId: pipeline.id,
        stageId: pipeline.stages[0].id,
        companyId,
        ownerId: lead.ownerId || user.id,
        contacts: { create: [{ contactId: contact.id, role: "decision maker" }] },
      },
    });
    dealId = deal.id;
  }

  await prisma.lead.update({
    where: { id },
    data: {
      status: "won",
      convertedAt: new Date(),
      convertedContactId: contact.id,
      companyId,
    },
  });

  await prisma.activity.create({
    data: {
      organizationId: user.organizationId,
      userId: user.id,
      type: "lead_converted",
      title: `Lead converted: ${lead.firstName} ${lead.lastName}`,
      leadId: id,
      contactId: contact.id,
      companyId,
      dealId,
    },
  });

  revalidatePath("/leads");
  revalidatePath("/contacts");
  revalidatePath("/deals");
  revalidatePath("/");
  redirect(`/contacts/${contact.id}`);
}

export async function deleteLead(fd: FormData) {
  const user = await guard();
  const id = s(fd, "id");
  await prisma.lead.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
  revalidatePath("/leads");
  revalidatePath("/");
  redirect("/leads");
}

// —— Contacts ——

export async function createContact(fd: FormData) {
  const user = await guard();
  const firstName = s(fd, "firstName");
  const lastName = s(fd, "lastName");
  if (!firstName || !lastName) throw new Error("Name is required");

  const contact = await prisma.contact.create({
    data: {
      organizationId: user.organizationId,
      firstName,
      lastName,
      jobTitle: opt(fd, "jobTitle"),
      email: opt(fd, "email"),
      mobile: opt(fd, "mobile"),
      officePhone: opt(fd, "officePhone"),
      linkedin: opt(fd, "linkedin"),
      website: opt(fd, "website"),
      address: opt(fd, "address"),
      notes: opt(fd, "notes"),
      leadSource: opt(fd, "leadSource"),
      companyId: opt(fd, "companyId"),
    },
  });

  await prisma.activity.create({
    data: {
      organizationId: user.organizationId,
      userId: user.id,
      type: "contact_created",
      title: `Contact created: ${firstName} ${lastName}`,
      contactId: contact.id,
    },
  });

  revalidatePath("/contacts");
  revalidatePath("/");
  redirect(`/contacts/${contact.id}`);
}

export async function updateContact(fd: FormData) {
  const user = await guard();
  const id = s(fd, "id");
  await prisma.contact.update({
    where: { id },
    data: {
      firstName: s(fd, "firstName"),
      lastName: s(fd, "lastName"),
      jobTitle: opt(fd, "jobTitle"),
      email: opt(fd, "email"),
      mobile: opt(fd, "mobile"),
      officePhone: opt(fd, "officePhone"),
      linkedin: opt(fd, "linkedin"),
      website: opt(fd, "website"),
      address: opt(fd, "address"),
      notes: opt(fd, "notes"),
      leadSource: opt(fd, "leadSource"),
      companyId: opt(fd, "companyId"),
    },
  });
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${id}`);
  redirect(`/contacts/${id}`);
}

export async function deleteContact(fd: FormData) {
  await guard();
  const id = s(fd, "id");
  await prisma.contact.update({ where: { id }, data: { deletedAt: new Date() } });
  revalidatePath("/contacts");
  redirect("/contacts");
}

// —— Companies ——

export async function createCompany(fd: FormData) {
  const user = await guard();
  const name = s(fd, "name");
  if (!name) throw new Error("Company name is required");

  const company = await prisma.company.create({
    data: {
      organizationId: user.organizationId,
      name,
      website: opt(fd, "website"),
      industry: opt(fd, "industry"),
      size: opt(fd, "size"),
      estimatedRevenue: num(fd, "estimatedRevenue") || null,
      address: opt(fd, "address"),
      city: opt(fd, "city"),
      country: opt(fd, "country") || "United Kingdom",
      phone: opt(fd, "phone"),
      notes: opt(fd, "notes"),
      leadScore: num(fd, "leadScore"),
      prospectScore: num(fd, "prospectScore"),
      currentSystems: opt(fd, "currentSystems"),
      currentCrm: opt(fd, "currentCrm"),
      currentPhoneSystem: opt(fd, "currentPhoneSystem"),
      automationOpportunities: opt(fd, "automationOpportunities"),
      aiOpportunities: opt(fd, "aiOpportunities"),
      painPoints: opt(fd, "painPoints"),
      repetitiveTasks: opt(fd, "repetitiveTasks"),
      customerServiceIssues: opt(fd, "customerServiceIssues"),
      salesInefficiencies: opt(fd, "salesInefficiencies"),
      marketingInefficiencies: opt(fd, "marketingInefficiencies"),
      estimatedTimeSavings: opt(fd, "estimatedTimeSavings"),
      estimatedCostSavings: opt(fd, "estimatedCostSavings"),
      estimatedRevenueOpportunity: opt(fd, "estimatedRevenueOpportunity"),
      recommendedServices: opt(fd, "recommendedServices"),
    },
  });

  revalidatePath("/companies");
  redirect(`/companies/${company.id}`);
}

export async function updateCompany(fd: FormData) {
  await guard();
  const id = s(fd, "id");
  await prisma.company.update({
    where: { id },
    data: {
      name: s(fd, "name"),
      website: opt(fd, "website"),
      industry: opt(fd, "industry"),
      size: opt(fd, "size"),
      estimatedRevenue: num(fd, "estimatedRevenue") || null,
      address: opt(fd, "address"),
      city: opt(fd, "city"),
      country: opt(fd, "country"),
      phone: opt(fd, "phone"),
      notes: opt(fd, "notes"),
      leadScore: num(fd, "leadScore"),
      prospectScore: num(fd, "prospectScore"),
      currentSystems: opt(fd, "currentSystems"),
      currentCrm: opt(fd, "currentCrm"),
      currentPhoneSystem: opt(fd, "currentPhoneSystem"),
      automationOpportunities: opt(fd, "automationOpportunities"),
      aiOpportunities: opt(fd, "aiOpportunities"),
      painPoints: opt(fd, "painPoints"),
      repetitiveTasks: opt(fd, "repetitiveTasks"),
      customerServiceIssues: opt(fd, "customerServiceIssues"),
      salesInefficiencies: opt(fd, "salesInefficiencies"),
      marketingInefficiencies: opt(fd, "marketingInefficiencies"),
      estimatedTimeSavings: opt(fd, "estimatedTimeSavings"),
      estimatedCostSavings: opt(fd, "estimatedCostSavings"),
      estimatedRevenueOpportunity: opt(fd, "estimatedRevenueOpportunity"),
      recommendedServices: opt(fd, "recommendedServices"),
    },
  });
  revalidatePath("/companies");
  revalidatePath(`/companies/${id}`);
  redirect(`/companies/${id}`);
}

export async function deleteCompany(fd: FormData) {
  await guard();
  const id = s(fd, "id");
  await prisma.company.update({ where: { id }, data: { deletedAt: new Date() } });
  revalidatePath("/companies");
  redirect("/companies");
}

// —— Deals ——

export async function createDeal(fd: FormData) {
  const user = await guard();
  const name = s(fd, "name");
  if (!name) throw new Error("Deal name is required");

  let pipelineId = opt(fd, "pipelineId");
  let stageId = opt(fd, "stageId");

  if (!pipelineId || !stageId) {
    const pipeline = await prisma.pipeline.findFirst({
      where: { organizationId: user.organizationId, isDefault: true },
      include: { stages: { orderBy: { position: "asc" } } },
    });
    if (!pipeline?.stages[0]) throw new Error("No pipeline configured");
    pipelineId = pipeline.id;
    stageId = stageId || pipeline.stages[0].id;
  }

  const stage = await prisma.stage.findUnique({ where: { id: stageId! } });
  const contactId = opt(fd, "contactId");

  const deal = await prisma.deal.create({
    data: {
      organizationId: user.organizationId,
      name,
      value: num(fd, "value"),
      probability: num(fd, "probability", stage?.probability ?? 10),
      priority: s(fd, "priority") || "medium",
      expectedClose: date(fd, "expectedClose"),
      products: opt(fd, "products"),
      notes: opt(fd, "notes"),
      nextAction: opt(fd, "nextAction"),
      pipelineId: pipelineId!,
      stageId: stageId!,
      companyId: opt(fd, "companyId"),
      ownerId: opt(fd, "ownerId") || user.id,
      contacts: contactId
        ? { create: [{ contactId, role: "primary" }] }
        : undefined,
    },
  });

  await prisma.activity.create({
    data: {
      organizationId: user.organizationId,
      userId: user.id,
      type: "deal_created",
      title: `Deal created: ${name}`,
      dealId: deal.id,
      companyId: opt(fd, "companyId"),
    },
  });

  revalidatePath("/deals");
  revalidatePath("/pipeline");
  revalidatePath("/");
  redirect(`/deals/${deal.id}`);
}

export async function updateDeal(fd: FormData) {
  await guard();
  const id = s(fd, "id");
  const stageId = s(fd, "stageId");
  const existing = await prisma.deal.findUnique({ where: { id } });
  const stage = await prisma.stage.findUnique({ where: { id: stageId } });

  await prisma.deal.update({
    where: { id },
    data: {
      name: s(fd, "name"),
      value: num(fd, "value"),
      probability: num(fd, "probability", stage?.probability ?? 10),
      priority: s(fd, "priority") || "medium",
      expectedClose: date(fd, "expectedClose"),
      products: opt(fd, "products"),
      notes: opt(fd, "notes"),
      nextAction: opt(fd, "nextAction"),
      stageId,
      companyId: opt(fd, "companyId"),
      ownerId: opt(fd, "ownerId"),
      stageEnteredAt:
        existing && existing.stageId !== stageId ? new Date() : undefined,
    },
  });
  revalidatePath("/deals");
  revalidatePath("/pipeline");
  revalidatePath(`/deals/${id}`);
  redirect(`/deals/${id}`);
}

export async function moveDealStage(fd: FormData) {
  const user = await guard();
  const id = s(fd, "id");
  const stageId = s(fd, "stageId");
  if (!id || !stageId) return;

  const stage = await prisma.stage.findUnique({ where: { id: stageId } });
  await prisma.deal.update({
    where: { id },
    data: {
      stageId,
      probability: stage?.probability ?? undefined,
      stageEnteredAt: new Date(),
    },
  });

  await prisma.activity.create({
    data: {
      organizationId: user.organizationId,
      userId: user.id,
      type: "deal_stage_changed",
      title: `Deal moved to ${stage?.name ?? "new stage"}`,
      dealId: id,
    },
  });

  revalidatePath("/pipeline");
  revalidatePath("/deals");
  revalidatePath("/");
}

export async function deleteDeal(fd: FormData) {
  await guard();
  const id = s(fd, "id");
  await prisma.deal.update({ where: { id }, data: { deletedAt: new Date() } });
  revalidatePath("/deals");
  revalidatePath("/pipeline");
  redirect("/deals");
}

// —— Tasks ——

export async function createTask(fd: FormData) {
  const user = await guard();
  const title = s(fd, "title");
  if (!title) throw new Error("Title is required");

  await prisma.task.create({
    data: {
      organizationId: user.organizationId,
      title,
      description: opt(fd, "description"),
      dueDate: date(fd, "dueDate"),
      dueTime: opt(fd, "dueTime"),
      priority: s(fd, "priority") || "medium",
      type: s(fd, "type") || "follow_up",
      status: "open",
      assigneeId: opt(fd, "assigneeId") || user.id,
      creatorId: user.id,
      contactId: opt(fd, "contactId"),
      companyId: opt(fd, "companyId"),
      dealId: opt(fd, "dealId"),
      leadId: opt(fd, "leadId"),
    },
  });

  revalidatePath("/tasks");
  revalidatePath("/");
  const returnTo = opt(fd, "returnTo") || "/tasks";
  redirect(returnTo);
}

export async function toggleTask(fd: FormData) {
  await guard();
  const id = s(fd, "id");
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) return;
  await prisma.task.update({
    where: { id },
    data: {
      status: task.status === "completed" ? "open" : "completed",
      completedAt: task.status === "completed" ? null : new Date(),
    },
  });
  revalidatePath("/tasks");
  revalidatePath("/");
}

export async function deleteTask(fd: FormData) {
  await guard();
  const id = s(fd, "id");
  await prisma.task.update({ where: { id }, data: { deletedAt: new Date() } });
  revalidatePath("/tasks");
  redirect("/tasks");
}

// —— Meetings ——

export async function createMeeting(fd: FormData) {
  const user = await guard();
  const title = s(fd, "title");
  const startAt = date(fd, "startAt");
  if (!title || !startAt) throw new Error("Title and start time required");

  const endRaw = date(fd, "endAt");
  const endAt = endRaw ?? new Date(startAt.getTime() + 60 * 60 * 1000);

  const meeting = await prisma.meeting.create({
    data: {
      organizationId: user.organizationId,
      title,
      description: opt(fd, "description"),
      startAt,
      endAt,
      location: opt(fd, "location"),
      meetingType: s(fd, "meetingType") || "zoom",
      zoomLink: opt(fd, "zoomLink") || "https://zoom.us/j/ready-for-integration",
      ownerId: user.id,
      companyId: opt(fd, "companyId"),
      dealId: opt(fd, "dealId"),
      notes: opt(fd, "notes"),
    },
  });

  const contactId = opt(fd, "contactId");
  if (contactId) {
    await prisma.meetingAttendee.create({
      data: { meetingId: meeting.id, contactId },
    });
  }

  revalidatePath("/calendar");
  revalidatePath("/communications");
  revalidatePath("/");
  const returnTo = opt(fd, "returnTo") || "/calendar";
  redirect(returnTo);
}

// —— Communications / Notes ——

export async function logCommunication(fd: FormData) {
  const user = await guard();
  const subject = s(fd, "subject");
  if (!subject) throw new Error("Subject is required");

  await prisma.communication.create({
    data: {
      organizationId: user.organizationId,
      type: s(fd, "type") || "note",
      direction: s(fd, "direction") || "outbound",
      subject,
      body: opt(fd, "body"),
      status: "logged",
      duration: num(fd, "duration") || null,
      occurredAt: date(fd, "occurredAt") || new Date(),
      contactId: opt(fd, "contactId"),
      companyId: opt(fd, "companyId"),
      dealId: opt(fd, "dealId"),
      createdById: user.id,
    },
  });

  revalidatePath("/communications");
  revalidatePath("/");
  const returnTo = opt(fd, "returnTo") || "/communications";
  redirect(returnTo);
}

export async function createNote(fd: FormData) {
  const user = await guard();
  const content = s(fd, "content");
  if (!content) throw new Error("Note content required");

  await prisma.note.create({
    data: {
      organizationId: user.organizationId,
      content,
      authorId: user.id,
      contactId: opt(fd, "contactId"),
      companyId: opt(fd, "companyId"),
      dealId: opt(fd, "dealId"),
    },
  });

  revalidatePath("/");
  const returnTo = opt(fd, "returnTo") || "/communications";
  redirect(returnTo);
}

// —— Documents ——

export async function createDocument(fd: FormData) {
  const user = await guard();
  const name = s(fd, "name");
  if (!name) throw new Error("Document name required");

  await prisma.document.create({
    data: {
      organizationId: user.organizationId,
      name,
      type: s(fd, "type") || "file",
      notes: opt(fd, "notes"),
      url: opt(fd, "url"),
      uploadedById: user.id,
      contactId: opt(fd, "contactId"),
      companyId: opt(fd, "companyId"),
      dealId: opt(fd, "dealId"),
    },
  });

  revalidatePath("/documents");
  redirect("/documents");
}

// —— Automations ——

export async function createAutomation(fd: FormData) {
  const user = await guard();
  const name = s(fd, "name");
  if (!name) throw new Error("Name required");

  await prisma.automation.create({
    data: {
      organizationId: user.organizationId,
      name,
      description: opt(fd, "description"),
      enabled: s(fd, "enabled") === "on",
      triggerType: s(fd, "triggerType"),
      conditionType: opt(fd, "conditionType"),
      actionType: s(fd, "actionType"),
      triggerConfig: opt(fd, "triggerConfig"),
      conditionConfig: opt(fd, "conditionConfig"),
      actionConfig: opt(fd, "actionConfig"),
    },
  });

  revalidatePath("/automations");
  redirect("/automations");
}

export async function toggleAutomation(fd: FormData) {
  await guard();
  const id = s(fd, "id");
  const auto = await prisma.automation.findUnique({ where: { id } });
  if (!auto) return;
  await prisma.automation.update({
    where: { id },
    data: { enabled: !auto.enabled },
  });
  revalidatePath("/automations");
}

// —— Dashboard layout ——

export async function saveDashboardLayout(widgets: string[]) {
  const user = await requireUser();
  await prisma.dashboardLayout.upsert({
    where: { userId: user.id },
    create: { userId: user.id, widgets: JSON.stringify(widgets) },
    update: { widgets: JSON.stringify(widgets) },
  });
  revalidatePath("/");
}

// —— Notifications ——

export async function markNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });
  revalidatePath("/");
}

// —— Settings / webhooks ——

export async function saveWebhook(fd: FormData) {
  const user = await guard();
  await prisma.webhook.create({
    data: {
      organizationId: user.organizationId,
      name: s(fd, "name"),
      url: s(fd, "url"),
      secret: opt(fd, "secret"),
      events: s(fd, "events") || "[]",
      enabled: false,
    },
  });
  revalidatePath("/settings");
  redirect("/settings?tab=webhooks");
}

export async function completeOnboarding(fd: FormData) {
  const user = await requireUser();
  await prisma.organization.update({
    where: { id: user.organizationId },
    data: {
      onboarding: JSON.stringify({ step: 8, completed: true }),
      name: s(fd, "companyName") || user.organization.name,
    },
  });
  redirect("/");
}

export async function skipOnboarding() {
  const user = await requireUser();
  await prisma.organization.update({
    where: { id: user.organizationId },
    data: { onboarding: JSON.stringify({ step: 8, completed: true, skipped: true }) },
  });
  redirect("/");
}
