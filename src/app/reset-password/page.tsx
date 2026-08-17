import Link from "next/link";
import { YasLogo } from "@/components/brand/yas-logo";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token = "", error } = await searchParams;
  return <section className="customer-auth account-recovery"><form action="/api/auth/customer/reset-password" method="post"><YasLogo size="admin"/><span className="eyebrow">YAS ACCOUNT SECURITY</span><h1>Reset Password</h1>{(!token || error === "invalid") && <p className="form-error" role="alert">This reset link is invalid, expired, or already used.</p>}{error === "password" && <p className="form-error" role="alert">Use at least 10 characters with uppercase, lowercase, and a number. Both entries must match.</p>}{token && <><input type="hidden" name="token" value={token}/><label>New Password<input name="password" type="password" minLength={10} autoComplete="new-password" required/></label><label>Confirm Password<input name="confirmPassword" type="password" minLength={10} autoComplete="new-password" required/></label><small>At least 10 characters, including uppercase, lowercase, and a number.</small><button className="button dark">Set New Password</button></>}<Link href={!token ? "/forgot-password" : "/login"}>{!token ? "Request a new link" : "Back to sign in"}</Link></form></section>;
}
