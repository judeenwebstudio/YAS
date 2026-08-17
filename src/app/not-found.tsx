import Link from "next/link";
import { YasLogo } from "@/components/brand/yas-logo";

export default function NotFound() {
  return <section className="system-state"><YasLogo variant="dark" size="admin"/><span className="eyebrow">YAS / 404</span><h1>Page not found.</h1><p>The page you requested does not exist or is no longer available.</p><div><Link className="button dark" href="/">Return Home</Link><Link className="button outline" href="/shop">Shop Products</Link></div></section>;
}
