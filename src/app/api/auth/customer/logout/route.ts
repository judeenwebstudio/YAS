import { NextResponse } from "next/server"; import { CUSTOMER_COOKIE } from "@/lib/customer-auth";
export async function POST(request: Request) { const response = NextResponse.redirect(new URL("/login", request.url), 303); response.cookies.set(CUSTOMER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 }); return response; }
