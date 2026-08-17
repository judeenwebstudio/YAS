import Link from "next/link";
import { YasLogo } from "@/components/brand/yas-logo";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const success = (await searchParams).status === "success";
  return <section className="customer-auth account-recovery"><div className="auth-result"><YasLogo size="admin"/><span className="eyebrow">YAS EMAIL VERIFICATION</span><h1>{success ? "Email Verified" : "Link Not Valid"}</h1><p>{success ? "Your email is verified. Your existing account session remains available." : "This verification link is invalid, expired, or already used."}</p><Link className="button dark" href={success ? "/account" : "/resend-verification"}>{success ? "Go to My Account" : "Send Another Link"}</Link></div></section>;
}
