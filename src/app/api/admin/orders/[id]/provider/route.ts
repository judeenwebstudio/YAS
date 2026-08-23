import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { changeOrderFulfilmentProvider } from "@/lib/fulfilment-router";
import { FulfillmentProvider } from "@prisma/client";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    const { id } = await params;
    const body = await request.json();

    const provider = body.provider as FulfillmentProvider;
    if (!["QIKINK", "GETPRINTX", "MANUAL"].includes(provider)) {
      return NextResponse.json({ error: "Invalid fulfilment provider." }, { status: 400 });
    }

    const result = await changeOrderFulfilmentProvider(id, provider, session.adminId);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, provider });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to change provider" },
      { status: 400 }
    );
  }
}
