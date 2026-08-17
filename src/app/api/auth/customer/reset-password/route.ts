import { NextResponse } from "next/server";
import { CUSTOMER_COOKIE } from "@/lib/customer-auth";
import { isStrongCustomerPassword, resetCustomerPassword } from "@/lib/customer-account-security";
import { rateLimit, tokenHash } from "@/lib/security";

export async function POST(request: Request) {
  const data = Object.fromEntries(await request.formData());
  const token = String(data.token || "");
  const password = String(data.password || "");
  const confirmPassword = String(data.confirmPassword || "");
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`reset-password:${ip}:${tokenHash(token)}`, 5, 15 * 60_000)) {
    return NextResponse.redirect(new URL(`/reset-password?token=${encodeURIComponent(token)}&error=invalid`, request.url), 303);
  }
  if (password !== confirmPassword || !isStrongCustomerPassword(password)) {
    return NextResponse.redirect(new URL(`/reset-password?token=${encodeURIComponent(token)}&error=password`, request.url), 303);
  }
  const result = await resetCustomerPassword(token, password);
  if (!result.ok) return NextResponse.redirect(new URL("/reset-password?error=invalid", request.url), 303);
  const response = NextResponse.redirect(new URL("/login?reset=success", request.url), 303);
  response.cookies.set(CUSTOMER_COOKIE, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax" });
  return response;
}
