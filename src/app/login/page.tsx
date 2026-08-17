import Link from "next/link";
import { YasLogo } from "@/components/brand/yas-logo";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; reset?: string }> }) {
  const params = await searchParams;
  return <section className="customer-auth"><form action="/api/auth/customer/login" method="post"><YasLogo size="admin"/><span className="eyebrow">YAS CUSTOMER ACCOUNT</span><h1>Welcome Back</h1>{params.error && <p className="form-error">Invalid email or password.</p>}{params.reset === "success" && <p className="auth-notice" role="status">Password changed. Sign in with your new password.</p>}<input type="hidden" name="next" value={params.next || "/account"}/><label>Email<input name="email" type="email" autoComplete="email" required/></label><label>Password<input name="password" type="password" autoComplete="current-password" required/></label><button className="button dark">Sign In</button><Link href="/forgot-password">Forgot Password?</Link><p>New to YAS? <Link href="/register">Create Account</Link></p></form></section>;
}
