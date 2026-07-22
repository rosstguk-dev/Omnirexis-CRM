import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

function resolveSeedDbPath() {
  if (process.env.SQLITE_PATH?.trim()) {
    const configuredPath = process.env.SQLITE_PATH.trim();
    return path.isAbsolute(configuredPath)
      ? configuredPath
      : path.join(process.cwd(), configuredPath);
  }

  const databaseUrl = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  const filePath = databaseUrl.startsWith("file:")
    ? databaseUrl.replace(/^file:/, "")
    : databaseUrl;
  return path.isAbsolute(filePath)
    ? filePath
    : path.join(process.cwd(), filePath);
}

function requiredDemoPassword() {
  const password = process.env.DEMO_USER_PASSWORD?.trim();
  if (!password) {
    throw new Error(
      "DEMO_USER_PASSWORD must be set before creating fictional demonstration users.",
    );
  }
  return password;
}

const filePath = resolveSeedDbPath();
fs.mkdirSync(path.dirname(filePath), { recursive: true });
const adapter = new PrismaBetterSqlite3({ url: filePath });
const prisma = new PrismaClient({ adapter });

async function clearDatabase() {
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.dashboardLayout.deleteMany();
  await prisma.session.deleteMany();
  await prisma.webhook.deleteMany();
  await prisma.customField.deleteMany();
  await prisma.automation.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.tagOnLead.deleteMany();
  await prisma.tagOnContact.deleteMany();
  await prisma.tagOnCompany.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.document.deleteMany();
  await prisma.note.deleteMany();
  await prisma.communication.deleteMany();
  await prisma.meetingAttendee.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.task.deleteMany();
  await prisma.dealContact.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.company.deleteMany();
  await prisma.stage.deleteMany();
  await prisma.pipeline.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();
}

async function main() {
  const existingUsers = await prisma.user.count().catch(() => 0);
  if (existingUsers > 0 && process.env.SEED_ALLOW_WIPE !== "true") {
    throw new Error(
      "Refusing to replace a non-empty database. Set SEED_ALLOW_WIPE=true only for an intentional local reset.",
    );
  }

  await clearDatabase();

  const organization = await prisma.organization.create({
    data: {
      name: "Example CRM Demonstration Ltd",
      website: "https://example.com",
      industry: "Fictional demonstration services",
      demoMode: true,
      onboarding: JSON.stringify({ step: 8, completed: true }),
    },
  });

  const passwordHash = await bcrypt.hash(requiredDemoPassword(), 10);
  const owner = await prisma.user.create({
    data: {
      organizationId: organization.id,
      email: "demo.owner@example.com",
      name: "Demo Owner",
      title: "Fictional Account Owner",
      role: "owner",
      passwordHash,
    },
  });

  const pipeline = await prisma.pipeline.create({
    data: {
      organizationId: organization.id,
      name: "Demonstration Sales Pipeline",
      isDefault: true,
      stages: {
        create: [
          { name: "New", key: "new", position: 0, probability: 10 },
          { name: "Qualified", key: "qualified", position: 1, probability: 40 },
          { name: "Proposal", key: "proposal", position: 2, probability: 70 },
          { name: "Won", key: "won", position: 3, probability: 100, isWon: true },
          { name: "Lost", key: "lost", position: 4, probability: 0, isLost: true },
        ],
      },
    },
    include: { stages: true },
  });

  const company = await prisma.company.create({
    data: {
      organizationId: organization.id,
      name: "Example Manufacturing Company",
      website: "https://example.com",
      industry: "Fictional manufacturing",
      phone: "+44 1632 960001",
      address: "1 Example Road",
      city: "Exampleton",
      country: "United Kingdom",
      notes: "Fictional company created solely for product demonstration.",
    },
  });

  const contact = await prisma.contact.create({
    data: {
      organizationId: organization.id,
      companyId: company.id,
      firstName: "Casey",
      lastName: "Example",
      jobTitle: "Demonstration Contact",
      email: "casey.example@example.com",
      mobile: "+44 1632 960002",
      website: "https://example.com",
      notes: "Fictional contact created solely for product demonstration.",
    },
  });

  const lead = await prisma.lead.create({
    data: {
      organizationId: organization.id,
      firstName: "Jordan",
      lastName: "Example",
      title: "Fictional Lead",
      email: "jordan.example@example.com",
      phone: "+44 1632 960003",
      website: "https://example.com",
      companyName: "Example Prospect Company",
      status: "new",
      stageId: pipeline.stages[0].id,
      source: "Demonstration data",
      score: 50,
      estimatedValue: 10000,
      ownerId: owner.id,
      notes: "Fictional lead created solely for product demonstration.",
    },
  });

  const deal = await prisma.deal.create({
    data: {
      organizationId: organization.id,
      name: "Example Demonstration Project",
      value: 25000,
      probability: 40,
      pipelineId: pipeline.id,
      stageId: pipeline.stages[1].id,
      companyId: company.id,
      ownerId: owner.id,
      notes: "Fictional opportunity created solely for product demonstration.",
    },
  });

  await prisma.dealContact.create({
    data: { dealId: deal.id, contactId: contact.id, role: "Demo stakeholder" },
  });

  await prisma.task.create({
    data: {
      organizationId: organization.id,
      title: "Follow up on fictional demonstration",
      description: "Example task containing no customer information.",
      assigneeId: owner.id,
      creatorId: owner.id,
      companyId: company.id,
      contactId: contact.id,
      dealId: deal.id,
      leadId: lead.id,
    },
  });

  await prisma.document.create({
    data: {
      organizationId: organization.id,
      name: "Example Demonstration Proposal.pdf",
      type: "proposal",
      url: "https://example.com/demo/example-proposal.pdf",
      notes: "Fictional document metadata; no file or customer content is included.",
      uploadedById: owner.id,
      companyId: company.id,
      contactId: contact.id,
      dealId: deal.id,
    },
  });

  await prisma.notification.create({
    data: {
      organizationId: organization.id,
      userId: owner.id,
      title: "Fictional demonstration data ready",
      body: "All displayed identities and records use reserved example data.",
      type: "info",
    },
  });

  console.log("Fictional demonstration data created successfully.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
