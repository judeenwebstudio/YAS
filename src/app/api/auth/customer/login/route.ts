import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { CUSTOMER_COOKIE } from "@/lib/customer-auth";
import { rateLimit, signSession, verifyPassword } from "@/lib/security";
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!rateLimit(`customer-login:${ip}`, 8, 300_000)) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  const data = Object.fromEntries(await request.formData());
  const customer = await db.customer.findUnique({ where: { email: String(data.email || "").trim().toLowerCase() } });
  if (!customer?.isActive || !customer.password || !(await verifyPassword(String(data.password || ""), customer.password))) return NextResponse.redirect(new URL("/login?error=invalid", request.url), 303);
  const token = await signSession({ sub: customer.id, role: "CUSTOMER", kind: "customer", sessionVersion: customer.sessionVersion });
  const next = String(data.next || "/account");
  const response = NextResponse.redirect(new URL(next.startsWith("/account") ? next : "/account", request.url), 303);
  response.cookies.set(CUSTOMER_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 604800 });
  return response;
}
