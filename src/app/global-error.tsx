"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("YAS application error", { digest: error.digest }); }, [error]);
  return <html lang="en"><body style={{ margin: 0, background: "#f4f2ed", color: "#111", fontFamily: "Arial, sans-serif" }}><main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, padding: 24, textAlign: "center" }}><span style={{ color: "#b00020", fontSize: 12, fontWeight: 800, letterSpacing: ".2em" }}>YAS / ERROR</span><h1 style={{ margin: 0, fontSize: "clamp(42px, 7vw, 82px)", letterSpacing: "-.06em" }}>Something went wrong.</h1><p style={{ maxWidth: 560, margin: 0, color: "#666", lineHeight: 1.6 }}>We could not load this page. Please try again or return home.</p><div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 10 }}><button onClick={reset} style={{ border: 0, borderRadius: 6, background: "#111", color: "#fff", cursor: "pointer", padding: "15px 24px", fontWeight: 800 }}>Try Again</button><Link href="/" style={{ border: "1px solid #111", borderRadius: 6, color: "#111", padding: "15px 24px", fontWeight: 800, textDecoration: "none" }}>Return Home</Link></div></main></body></html>;
}
