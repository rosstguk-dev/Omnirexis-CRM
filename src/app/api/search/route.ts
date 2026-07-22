import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ results: [] }, { status: 401 });
  }

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const orgId = user.organizationId;
  const like = { contains: q };

  const [contacts, companies, deals, leads, tasks, documents, communications] =
    await Promise.all([
      prisma.contact.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          OR: [
            { firstName: like },
            { lastName: like },
            { email: like },
            { mobile: like },
            { officePhone: like },
          ],
        },
        take: 6,
      }),
      prisma.company.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          OR: [{ name: like }, { phone: like }, { website: like }],
        },
        take: 5,
      }),
      prisma.deal.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          name: like,
        },
        take: 5,
      }),
      prisma.lead.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          OR: [
            { firstName: like },
            { lastName: like },
            { email: like },
            { companyName: like },
            { phone: like },
          ],
        },
        take: 5,
      }),
      prisma.task.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          title: like,
        },
        take: 5,
      }),
      prisma.document.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          name: like,
        },
        take: 4,
      }),
      prisma.communication.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          OR: [{ subject: like }, { body: like }],
        },
        take: 4,
      }),
    ]);

  const results = [
    ...contacts.map((c) => ({
      type: "contact",
      id: c.id,
      title: `${c.firstName} ${c.lastName}`,
      subtitle: c.email ?? c.mobile ?? undefined,
      href: `/contacts/${c.id}`,
    })),
    ...companies.map((c) => ({
      type: "company",
      id: c.id,
      title: c.name,
      subtitle: c.industry ?? undefined,
      href: `/companies/${c.id}`,
    })),
    ...deals.map((d) => ({
      type: "deal",
      id: d.id,
      title: d.name,
      href: `/deals/${d.id}`,
    })),
    ...leads.map((l) => ({
      type: "lead",
      id: l.id,
      title: `${l.firstName} ${l.lastName}`,
      subtitle: l.companyName ?? l.email ?? undefined,
      href: `/leads/${l.id}`,
    })),
    ...tasks.map((t) => ({
      type: "task",
      id: t.id,
      title: t.title,
      href: `/tasks`,
    })),
    ...documents.map((d) => ({
      type: "document",
      id: d.id,
      title: d.name,
      href: `/documents`,
    })),
    ...communications.map((c) => ({
      type: c.type,
      id: c.id,
      title: c.subject,
      href: `/communications`,
    })),
  ];

  return NextResponse.json({ results });
}
