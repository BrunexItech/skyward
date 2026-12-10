"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Lock, Mail } from "lucide-react";

export function LoginCard({
  title,
  subtitle,
  onSubmit,
  footer,
}: {
  title: string;
  subtitle: string;
  onSubmit: (email: string, password: string) => Promise<void>;
  footer?: React.ReactNode;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(email, password);
    } catch (err: any) {
      setError(err?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
      <div className="sw-card" style={{ width: "100%", maxWidth: 400, padding: "2.25rem" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.25rem" }}>
          <Link href="/">
            <Image src="/brand/skyward-logo.png" alt="Skyward Airlines" width={150} height={59} style={{ objectFit: "contain" }} />
          </Link>
        </div>
        <h1 style={{ fontSize: "1.25rem", fontWeight: 700, textAlign: "center", margin: 0 }}>{title}</h1>
        <p style={{ color: "var(--sw-muted)", fontSize: "0.85rem", textAlign: "center", marginTop: "0.35rem" }}>{subtitle}</p>

        <form onSubmit={handleSubmit} style={{ marginTop: "1.75rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label className="sw-label">Email</label>
            <div style={{ position: "relative" }}>
              <Mail size={15} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--sw-muted)" }} />
              <input
                className="sw-input"
                style={{ paddingLeft: "2rem" }}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@skywardairlines.co.ke"
              />
            </div>
          </div>
          <div>
            <label className="sw-label">Password</label>
            <div style={{ position: "relative" }}>
              <Lock size={15} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--sw-muted)" }} />
              <input
                className="sw-input"
                style={{ paddingLeft: "2rem" }}
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && <p style={{ color: "var(--sw-red)", fontSize: "0.8rem", margin: 0 }}>{error}</p>}

          <button type="submit" className="sw-btn-primary" disabled={submitting} style={{ marginTop: "0.25rem" }}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        {footer}
      </div>
    </div>
  );
}
