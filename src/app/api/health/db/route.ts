import { NextResponse } from "next/server";
import {
  isRailwayRuntime,
  isVercelRuntime,
} from "@/lib/config";

/**
 * Diagnostic probe for SQLite/Prisma on the current runtime.
 * Returns JSON errors (no blank page) for startup debugging.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { prisma, resolveSqlitePath } = await import("@/lib/db");
    const sqlitePath = resolveSqlitePath();
    const users = await prisma.user.count();
    const leads = await prisma.lead.count();
    const demo = await prisma.user.findFirst({
      where: { email: "demo.owner@example.com" },
      select: { email: true, name: true },
    });

    return NextResponse.json({
      ok: true,
      railway: isRailwayRuntime(),
      vercel: isVercelRuntime(),
      sqlitePath,
      users,
      leads,
      demoUser: demo?.email ?? null,
      message: "SQLite/Prisma query succeeded.",
    });
  } catch (error) {
    const err = error as Error & { code?: string };
    return NextResponse.json(
      {
        ok: false,
        railway: isRailwayRuntime(),
        vercel: isVercelRuntime(),
        error: err?.message ?? String(error),
        code: err?.code ?? null,
        name: err?.name ?? null,
        message:
          "SQLite/Prisma failed. On Railway check volume mount /app/data and SQLITE_PATH.",
      },
      { status: 503 },
    );
  }
}
