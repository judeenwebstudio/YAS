import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyGetPrintXWebhookSignature } from "@/lib/getprintx";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-getprintx-signature") || request.headers.get("getprintx-signature");

    const verification = verifyGetPrintXWebhookSignature(rawBody, signatureHeader);

    let body: Record<string, unknown> = {};
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const eventId = String(body.event_id || body.id || body.webhook_id || `gpx_${Date.now()}`);
    const eventType = String(body.event || body.type || body.status || "unknown");
    const externalOrderId = String(body.order_id || body.external_order_id || "");

    console.info("[GetPrintX Webhook]", {
      eventId,
      eventType,
      externalOrderId,
      verificationPending: verification.pendingDocs,
    });

    if (externalOrderId) {
      const fulfilment = await db.fulfilmentRecord.findFirst({
        where: { externalOrderId, provider: "GETPRINTX" },
      });

      if (fulfilment) {
        await db.auditLog.create({
          data: {
            adminId: "system",
            action: "GETPRINTX_WEBHOOK_RECEIVED",
            entity: "FulfilmentRecord",
            entityId: fulfilment.id,
            metadata: {
              eventId,
              eventType,
              externalOrderId,
            },
          },
        });
      }
    }

    return NextResponse.json({
      received: true,
      provider: "GETPRINTX",
      verificationStatus: verification.pendingDocs ? "PENDING_DOCS" : "VERIFIED",
    });
  } catch (error: unknown) {
    console.error("[GetPrintX Webhook Error]", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Failed to process GetPrintX webhook event" },
      { status: 500 }
    );
  }
}
