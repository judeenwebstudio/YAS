import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

export async function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const isDev = process.env.NODE_ENV === "development";
  const isProductionHttps = process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://");

  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isProductionHttps) response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");

  const scriptSrc = `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}https://checkout.razorpay.com;`;

  const cspHeader = [
    "default-src 'self';",
    "img-src 'self' data: https://res.cloudinary.com;",
    scriptSrc,
    "style-src 'self' 'unsafe-inline';",
    "connect-src 'self' https://api.razorpay.com https://api.cloudinary.com;",
    "frame-src https://api.razorpay.com https://checkout.razorpay.com;",
    "frame-ancestors 'none';",
    "base-uri 'self';",
    "form-action 'self' https://api.razorpay.com https://checkout.razorpay.com;",
  ].join(" ");

  response.headers.set("Content-Security-Policy", cspHeader);

  if (request.nextUrl.pathname.startsWith("/admin") || request.nextUrl.pathname.startsWith("/api/admin")) {
    const token = request.cookies.get("blackxju_admin")?.value;
    const loginPage = request.nextUrl.pathname === "/admin/login";
    const invalidSessionLogin = loginPage && request.nextUrl.searchParams.get("session") === "invalid";
    if (invalidSessionLogin) {
      const loginResponse = NextResponse.next();
      loginResponse.cookies.delete("blackxju_admin");
      return loginResponse;
    }
    if (!token) return loginPage ? response : request.nextUrl.pathname.startsWith("/api/") ? NextResponse.json({error:"Unauthorized"},{status:401}) : NextResponse.redirect(new URL("/admin/login", request.url));
    try {
      const payload = (
        await jwtVerify(
          token,
          new TextEncoder().encode(process.env.AUTH_SECRET || "development-only-secret-change-me")
        )
      ).payload;
      if (payload.kind !== "admin") throw new Error("Unauthorized admin role");
      const role=String(payload.role||"");
      const path=request.nextUrl.pathname;
      const allowed=role==="SUPER_ADMIN"||(
        role==="ADMIN"&&!path.includes("/admins")&&!path.includes("/audit")
      )||(
        role==="ORDER_MANAGER"&&(path==="/admin"||path.startsWith("/admin/orders")||path.startsWith("/admin/customers")||path.startsWith("/admin/fulfilment")||path.startsWith("/api/admin/orders"))
      )||(
        role==="CATALOG_MANAGER"&&(path==="/admin"||path.startsWith("/admin/products")||path.startsWith("/admin/categories")||path.startsWith("/admin/inventory")||path.startsWith("/admin/media")||path.startsWith("/admin/banners")||path.startsWith("/api/admin/products")||path.startsWith("/api/admin/categories")||path.startsWith("/api/admin/inventory")||path.startsWith("/api/admin/uploads")||path.startsWith("/api/admin/media")||path.startsWith("/api/admin/banners"))
      )||(
        role==="SUPPORT"&&request.method==="GET"&&(path==="/admin"||path.startsWith("/admin/orders")||path.startsWith("/admin/customers"))
      );
      if(!allowed&&!loginPage&&path!=="/admin/forbidden")return request.nextUrl.pathname.startsWith("/api/")?NextResponse.json({error:"Forbidden"},{status:403}):NextResponse.redirect(new URL("/admin/forbidden",request.url));
      if (loginPage) return NextResponse.redirect(new URL("/admin", request.url));
    } catch {
      return loginPage ? response : request.nextUrl.pathname.startsWith("/api/") ? NextResponse.json({error:"Unauthorized"},{status:401}) : NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  if (request.nextUrl.pathname.startsWith("/account")) {
    const token = request.cookies.get("yas_customer")?.value;
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    if (!token) return NextResponse.redirect(loginUrl);
    try {
      const payload = (await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET || "development-only-secret-change-me"))).payload;
      if (payload.kind !== "customer") throw new Error("Unauthorized customer role");
    } catch { return NextResponse.redirect(loginUrl); }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
