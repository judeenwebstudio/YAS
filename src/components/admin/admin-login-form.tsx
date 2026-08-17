"use client";

import { FormEvent, useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { YasLogo } from "@/components/brand/yas-logo";

export function AdminLoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      if (!response.ok) {
        setError(response.status === 429 ? "Too many attempts. Please wait and try again." : "Invalid email or password");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="admin-login-card"><div className="admin-login-brand"><YasLogo variant="light" size="admin"/><span><LockKeyhole/> CONTROL ROOM / ADMIN ACCESS</span></div><h1>YAS Admin</h1><p>Sign in with your authorized administrator account.</p><form onSubmit={submit} noValidate><label htmlFor="admin-email">Email</label><input id="admin-email" name="email" type="email" autoComplete="username" inputMode="email" required disabled={submitting}/><label htmlFor="admin-password">Password</label><div className="admin-password-field"><input id="admin-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required disabled={submitting}/><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} disabled={submitting}>{showPassword ? <EyeOff/> : <Eye/>}</button></div>{error && <p className="admin-login-error" role="alert" aria-live="polite">{error}</p>}<button className="admin-login-submit" type="submit" disabled={submitting}>{submitting ? "Signing In…" : "Sign In"}</button></form></div>;
}
