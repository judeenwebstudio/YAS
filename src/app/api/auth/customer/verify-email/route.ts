import { NextResponse } from "next/server";
import { verifyCustomerEmail } from "@/lib/customer-account-security";
import { rateLimit, tokenHash } from "@/lib/security";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") || "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`verify-email:${ip}:${tokenHash(token)}`, 8, 15 * 60_000)) {
    return NextResponse.redirect(new URL("/verify-email?status=invalid", request.url), 303);
  }
  const result = await verifyCustomerEmail(token);
  return NextResponse.redirect(new URL(`/verify-email?status=${result.ok ? "success" : "invalid"}`, request.url), 303);
}
