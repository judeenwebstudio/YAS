import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { sendTransactionalEmail } from "@/lib/email";
import { rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();

    const ip = request.headers.get("x-forwarded-for") ?? "local";
    if (!rateLimit(`admin-email-test:${admin.sub}:${ip}`, 5, 60_000)) {
      return NextResponse.json({ error: "Rate limit exceeded (max 5 test emails per minute)." }, { status: 429 });
    }

    let recipient = process.env.ADMIN_EMAIL || "admin@example.com";
    try {
      const body = await request.json();
      if (body?.recipient && typeof body.recipient === "string" && body.recipient.includes("@")) {
        recipient = body.recipient.trim();
      }
    } catch {}

    const testEventKey = `admin-test-email:${Date.now()}`;
    const result = await sendTransactionalEmail({
      to: recipient,
      subject: "Test Email from YAS Admin",
      html: `
        <h2 style="color:#ffffff;margin:0 0 12px 0;">YAS Email Test</h2>
        <p style="color:#cbd5e1;margin:0 0 16px 0;">This is a test transactional email sent from your YAS admin control room.</p>
        <div style="background-color:#18181b;padding:12px;border-radius:6px;color:#2563eb;font-weight:700;font-size:13px;">
          ✓ Resend Email Provider Integration Active
        </div>
      `,
      eventKey: testEventKey,
      eventType: "ADMIN_TEST_EMAIL",
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to dispatch test email." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      recipient,
      messageId: result.messageId || "console-mock-id",
      message: "Test email dispatched successfully.",
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unauthorized" },
      { status: 401 }
    );
  }
}
