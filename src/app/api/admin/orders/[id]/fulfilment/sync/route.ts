import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { syncQikinkOrderStatus } from "@/lib/fulfilment";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    const result = await syncQikinkOrderStatus(id, String(admin.sub));

    return NextResponse.json({
      success: true,
      fulfilmentStatus: result.fulfilmentStatus,
      rawProviderStatus: result.rawProviderStatus,
      trackingNumber: result.trackingNumber,
      trackingUrl: result.trackingUrl,
      lastSyncAt: result.lastSyncAt,
      changed: result.changed,
    });
  } catch (error: unknown) {
    const safeError = error instanceof Error ? error.message : "Qikink status sync failed.";
    return NextResponse.json(
      { success: false, error: safeError },
      { status: 400 }
    );
  }
}
