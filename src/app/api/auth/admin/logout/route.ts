import { NextResponse } from "next/server";
import { ADMIN_COOKIE, getAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  const admin=await getAdminSession();
  if(admin)await db.auditLog?.create?.({data:{adminId:admin.id,action:"ADMIN_LOGOUT",entity:"AdminUser",entityId:admin.id,metadata:{result:"SUCCESS"}}})?.catch(()=>undefined);
  const response = NextResponse.redirect(new URL("/admin/login", request.url), 303);
  response.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
