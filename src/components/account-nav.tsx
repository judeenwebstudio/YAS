"use client";
import Link from "next/link"; import { usePathname } from "next/navigation";
const links = [["Overview","/account"],["My Orders","/account/orders"],["My Profile","/account/profile"],["Saved Addresses","/account/addresses"],["Wishlist","/account/wishlist"],["Security","/account/security"]];
export function AccountNav() { const path=usePathname(); return <nav className="account-nav" aria-label="Customer account">{links.map(([label,href])=><Link key={href} className={path===href?"active":""} href={href}>{label}</Link>)}<form action="/api/auth/customer/logout" method="post"><button>Logout</button></form></nav>; }
