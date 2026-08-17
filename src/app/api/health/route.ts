import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  let database = false;
  try {
    await db.$queryRaw`SELECT 1`;
    database = true;
  } catch (error) {
    logger.error("health.database_unavailable", { error });
  }
  return NextResponse.json(
    { status: database ? "ok" : "degraded", timestamp: new Date().toISOString(), checks: { database } },
    { status: database ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
