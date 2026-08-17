import Link from "next/link";
import { YasLogo } from "@/components/brand/yas-logo";

export default async function ResendVerificationPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;
  return <section className="customer-auth account-recovery"><form action="/api/auth/customer/resend-verification" method="post"><YasLogo size="admin"/><span className="eyebrow">YAS EMAIL VERIFICATION</span><h1>Verify Your Email</h1>{sent ? <div className="auth-notice" role="status"><strong>Verification email sent</strong><p>If the account needs verification, a new link is on its way.</p></div> : <><p>Enter your account email to receive a fresh single-use verification link.</p><label>Email<input name="email" type="email" autoComplete="email" required/></label><button className="button dark">Resend Verification</button></>}<Link href="/account">Back to My Account</Link></form></section>;
}
