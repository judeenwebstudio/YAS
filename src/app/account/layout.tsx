import Link from "next/link";
import { AccountNav } from "@/components/account-nav";
import { requireCustomer } from "@/lib/customer-auth";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const customer = await requireCustomer();
  return <section className="account-shell"><header><span className="eyebrow">YAS CUSTOMER ACCOUNT</span><h1>Welcome back, {customer.name.split(" ")[0]}</h1></header>{!customer.emailVerifiedAt && <div className="verification-banner" role="status"><div><strong>Email not verified</strong><span>Verify your email to strengthen account recovery.</span></div><Link href="/resend-verification">Resend verification email</Link></div>}<div className="account-layout"><AccountNav/><div className="account-content">{children}</div></div></section>;
}
