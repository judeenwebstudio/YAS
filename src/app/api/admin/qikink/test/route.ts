import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getQikinkSandboxToken, getCachedTokenInfo } from "@/lib/qikink";
import { QikinkError } from "@/lib/qikink-errors";

export async function POST() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const wasCachedBefore = getCachedTokenInfo().isCached;

    // Requests or reuses a sandbox access token
    await getQikinkSandboxToken();

    const tokenInfo = getCachedTokenInfo();
    const clientId = process.env.QIKINK_CLIENT_ID || "";
    const maskedClientId = clientId.length > 4 ? `${clientId.substring(0, 4)}***` : "Not configured";

    return NextResponse.json({
      success: true,
      mode: process.env.QIKINK_MODE || "sandbox",
      clientId: maskedClientId,
      tokenState: wasCachedBefore ? "reused_cached_token" : "generated_new_token",
      remainingValiditySeconds: tokenInfo.remainingSeconds,
      message: "Successfully connected to Qikink Sandbox API. Access token verified and cached server-side.",
    });
  } catch (error: unknown) {
    if (error instanceof QikinkError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          errorType: error.name,
        },
        { status: error.statusCode }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to connect to Qikink Sandbox API",
      },
      { status: 500 }
    );
  }
}
