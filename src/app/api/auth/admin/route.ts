import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit, signSession, verifyPassword } from "@/lib/security";
import { ADMIN_COOKIE } from "@/lib/admin";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!rateLimit(`admin-login:${ip}`, 5, 300_000)) {
    return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  }

  const type = request.headers.get("content-type") ?? "";
  const input = type.includes("json")
    ? await request.json()
    : Object.fromEntries(await request.formData());

  const email = String(input.email || "").trim().toLowerCase();
  const password = String(input.password || "");
  if (!/^[^@]+@[^@]+\.[^@]+$/.test(email) || !password) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 400 });
  }
  const admin = await db.adminUser.findUnique({
    where: { email },
  });

  const pwdHash = admin?.passwordHash || admin?.password || "";

  if (
    !admin ||
    !admin.active ||
    !pwdHash || !(await verifyPassword(password, pwdHash))
  ) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const token = await signSession({ sub: admin.id, role: admin.role, kind: "admin", sessionVersion: admin.sessionVersion });

  await db.auditLog?.create?.({data:{adminId:admin.id,action:"ADMIN_LOGIN_SUCCEEDED",entity:"AdminUser",entityId:admin.id,metadata:{result:"SUCCESS"}}})?.catch(()=>undefined);

  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 604800,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
