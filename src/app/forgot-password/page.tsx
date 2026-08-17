import Link from "next/link";
import { YasLogo } from "@/components/brand/yas-logo";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;
  return <section className="customer-auth account-recovery"><form action="/api/auth/customer/forgot-password" method="post"><YasLogo size="admin"/><span className="eyebrow">YAS ACCOUNT RECOVERY</span><h1>Forgot Password</h1>{sent ? <div className="auth-notice" role="status"><strong>Reset email sent</strong><p>If an account exists for that email, a secure reset link is on its way.</p></div> : <><p>Enter your account email and we will send a single-use reset link.</p><label>Email<input name="email" type="email" autoComplete="email" required/></label><button className="button dark">Send Reset Link</button></>}<Link href="/login">Back to sign in</Link></form></section>;
}
