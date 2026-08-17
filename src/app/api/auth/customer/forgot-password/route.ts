import { NextResponse } from "next/server";
import { requestPasswordReset } from "@/lib/customer-account-security";
import { rateLimit, tokenHash } from "@/lib/security";

export async function POST(request: Request) {
  const data = Object.fromEntries(await request.formData());
  const email = String(data.email || "").trim().toLowerCase();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const permitted = rateLimit(`forgot-password:ip:${ip}`, 5, 15 * 60_000)
    && rateLimit(`forgot-password:email:${tokenHash(email)}`, 3, 15 * 60_000);
  if (permitted && /^[^@]+@[^@]+\.[^@]+$/.test(email)) await requestPasswordReset(email);
  return NextResponse.redirect(new URL("/forgot-password?sent=1", request.url), 303);
}
