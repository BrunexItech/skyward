"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import Image from "next/image";
import { authApi } from "@/lib/api";

export default function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setSubmitting(true);
    try {
      const { access_token, refresh_token } = await authApi.acceptInvite(token, password);
      window.localStorage.setItem("sw_access_token", access_token);
      window.localStorage.setItem("sw_refresh_token", refresh_token);
      toast.success("Account activated");
      router.replace("/dashboard");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
      <div className="sw-card" style={{ width: "100%", maxWidth: 400, padding: "2.25rem" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.25rem" }}>
          <Image src="/brand/skyward-logo.png" alt="Skyward Airlines" width={150} height={59} style={{ objectFit: "contain" }} />
        </div>
        <h1 style={{ fontSize: "1.25rem", fontWeight: 700, textAlign: "center", margin: 0 }}>Set your password</h1>
        <p style={{ color: "var(--sw-muted)", fontSize: "0.85rem", textAlign: "center", marginTop: "0.35rem" }}>
          Activate your Skyward staff account
        </p>
        <form onSubmit={submit} style={{ marginTop: "1.75rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label className="sw-label">New password</label>
            <input className="sw-input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label className="sw-label">Confirm password</label>
            <input className="sw-input" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <button type="submit" className="sw-btn-primary" disabled={submitting}>
            {submitting ? "Activating…" : "Activate account"}
          </button>
        </form>
      </div>
    </div>
  );
}
