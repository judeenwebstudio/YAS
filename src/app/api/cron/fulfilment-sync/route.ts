import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { syncQikinkOrderStatus } from "@/lib/fulfilment";

export async function GET(request: Request) {
  return handleCronSync(request);
}

export async function POST(request: Request) {
  return handleCronSync(request);
}

async function handleCronSync(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const secretHeader = request.headers.get("x-cron-secret");
  const url = new URL(request.url);
  const secretQuery = url.searchParams.get("secret");

  const isAuthorized =
    Boolean(cronSecret) &&
    (authHeader === `Bearer ${cronSecret}` ||
      secretHeader === cronSecret ||
      secretQuery === cronSecret);

  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized cron request." }, { status: 401 });
  }

  const batchSize = Math.min(
    Math.max(Number(process.env.QIKINK_SYNC_BATCH_SIZE) || 20, 1),
    30
  );

  // Query active, non-terminal Qikink fulfilment records
  const records = await db.fulfilmentRecord.findMany({
    where: {
      provider: "QIKINK",
      externalOrderId: { not: null },
      status: {
        notIn: ["DELIVERED", "CANCELLED", "RETURNED", "RTO"],
      },
    },
    orderBy: [
      { lastSyncAt: "asc" },
      { createdAt: "asc" },
    ],
    take: batchSize,
  });

  const results: Array<{
    orderId: string;
    externalOrderId: string;
    success: boolean;
    changed?: boolean;
    status?: string;
    error?: string;
  }> = [];

  let processedCount = 0;
  let updatedCount = 0;
  let errorsCount = 0;

  for (const record of records) {
    if (!record.externalOrderId) continue;
    processedCount++;

    try {
      const syncResult = await syncQikinkOrderStatus(record.orderId);
      if (syncResult.changed) updatedCount++;

      results.push({
        orderId: record.orderId,
        externalOrderId: record.externalOrderId,
        success: true,
        changed: syncResult.changed,
        status: syncResult.fulfilmentStatus,
      });
    } catch (err: unknown) {
      errorsCount++;
      const errMsg = err instanceof Error ? err.message : "Sync error";

      // Log error safely without exposing secrets
      console.error(`[Cron Sync Error] Failed to sync order ${record.orderId} (${record.externalOrderId}): ${errMsg}`);

      results.push({
        orderId: record.orderId,
        externalOrderId: record.externalOrderId,
        success: false,
        error: errMsg,
      });
    }
  }

  return NextResponse.json({
    success: true,
    batchSize,
    processedCount,
    updatedCount,
    errorsCount,
    results,
  });
}
