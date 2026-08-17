import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendCustomerVerification } from "@/lib/customer-account-security";
import { rateLimit, tokenHash } from "@/lib/security";

export async function POST(request: Request) {
  const data = Object.fromEntries(await request.formData());
  const email = String(data.email || "").trim().toLowerCase();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const permitted = rateLimit(`resend-verification:ip:${ip}`, 5, 15 * 60_000)
    && rateLimit(`resend-verification:email:${tokenHash(email)}`, 3, 15 * 60_000);
  if (permitted && /^[^@]+@[^@]+\.[^@]+$/.test(email)) {
    const customer = await db.customer.findUnique({ where: { email }, select: { id: true, emailVerifiedAt: true } });
    if (customer && !customer.emailVerifiedAt) await sendCustomerVerification(customer.id);
  }
  return NextResponse.redirect(new URL("/resend-verification?sent=1", request.url), 303);
}
