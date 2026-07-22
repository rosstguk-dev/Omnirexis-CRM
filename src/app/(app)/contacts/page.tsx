import Link from "next/link";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { fullName } from "@/lib/constants";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const { q = "" } = await searchParams;
  const query = q.trim();

  const contacts = await prisma.contact.findMany({
    where: {
      organizationId: user.organizationId,
      deletedAt: null,
      ...(query
        ? {
            OR: [
              { firstName: { contains: query } },
              { lastName: { contains: query } },
              { email: { contains: query } },
              { mobile: { contains: query } },
            ],
          }
        : {}),
    },
    include: { company: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <div>
      <PageHeader
        title="Contacts"
        description="People you sell to and support — with full activity history."
        actions={<ButtonLink href="/contacts/new">New contact</ButtonLink>}
      />
      <Card className="mb-4 p-3">
        <form className="flex gap-2">
          <input className="input" name="q" defaultValue={query} placeholder="Search contacts" />
          <button className="btn btn-secondary" type="submit">Search</button>
        </form>
      </Card>
      {contacts.length === 0 ? (
        <EmptyState
          title="No contacts"
          description="Convert a lead or add a contact manually."
          action={<ButtonLink href="/contacts/new">New contact</ButtonLink>}
        />
      ) : (
        <Card className="table-wrap overflow-hidden">
          <table className="data">
            <thead>
              <tr>
                <th>Name</th>
                <th>Company</th>
                <th>Email</th>
                <th>Mobile</th>
                <th>Title</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/contacts/${c.id}`} className="font-medium text-sky-300 hover:underline">
                      {fullName(c.firstName, c.lastName)}
                    </Link>
                  </td>
                  <td className="text-slate-400">
                    {c.company ? (
                      <Link href={`/companies/${c.company.id}`} className="hover:underline">
                        {c.company.name}
                      </Link>
                    ) : "—"}
                  </td>
                  <td className="text-slate-400">{c.email ?? "—"}</td>
                  <td className="text-slate-400">
                    {c.mobile ? (
                      <a href={`tel:${c.mobile}`} className="hover:text-sky-300">{c.mobile}</a>
                    ) : "—"}
                  </td>
                  <td className="text-slate-400">{c.jobTitle ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
