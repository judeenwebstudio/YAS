"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import { User } from "lucide-react";
export function CustomerProfileLink() { const [href, setHref] = useState("/login"); useEffect(() => { fetch("/api/auth/customer/session").then((r) => r.json()).then((x) => setHref(x.authenticated ? "/account" : "/login")).catch(() => {}); }, []); return <Link href={href} aria-label={href === "/account" ? "My Account" : "Customer Login"}><User className="icon" /></Link>; }
