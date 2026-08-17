import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { submitOrderToFulfilment } from "@/lib/fulfilment";

export async function POST(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    const { id } = await params;
    const result = await submitOrderToFulfilment(id, session.adminId);
    return NextResponse.json(result, { status: result.success ? 200 : result.status === "INELIGIBLE" ? 409 : 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Fulfilment failed" },
      { status: 400 }
    );
  }
}
