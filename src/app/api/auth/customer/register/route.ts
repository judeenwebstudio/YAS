import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { CUSTOMER_COOKIE } from "@/lib/customer-auth";
import { hashPassword, rateLimit, signSession } from "@/lib/security";
import { isStrongCustomerPassword, sendCustomerVerification } from "@/lib/customer-account-security";
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!rateLimit(`customer-register:${ip}`, 5, 300_000)) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  const data = Object.fromEntries(await request.formData());
  const email = String(data.email || "").trim().toLowerCase(); const password = String(data.password || "");
  if (!/^[^@]+@[^@]+\.[^@]+$/.test(email) || !isStrongCustomerPassword(password) || password !== String(data.confirmPassword || "") || data.terms !== "on") return NextResponse.redirect(new URL("/register?error=invalid", request.url), 303);
  if (await db.customer.findUnique({ where: { email } })) return NextResponse.redirect(new URL("/login?registered=existing", request.url), 303);
  const customer = await db.customer.create({ data: { name: `${String(data.firstName || "").trim()} ${String(data.lastName || "").trim()}`.trim(), email, phone: String(data.phone || "").trim(), password: await hashPassword(password) } });
  await sendCustomerVerification(customer.id);
  const token = await signSession({ sub: customer.id, role: "CUSTOMER", kind: "customer", sessionVersion: customer.sessionVersion });
  const response = NextResponse.redirect(new URL("/account?verification=sent", request.url), 303);
  response.cookies.set(CUSTOMER_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 604800 }); return response;
}
