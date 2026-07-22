import { NextResponse } from "next/server";
import {
  isRailwayRuntime,
  isVercelRuntime,
} from "@/lib/config";

/**
 * Lightweight health check that does NOT import Prisma/SQLite.
 * Railway should point healthchecks at this path.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "omnirexis-crm",
    railway: isRailwayRuntime(),
    vercel: isVercelRuntime(),
    node: process.version,
    port: process.env.PORT ?? null,
    time: new Date().toISOString(),
    note: "Process health only. Use /api/health/db for SQLite/Prisma.",
  });
}
