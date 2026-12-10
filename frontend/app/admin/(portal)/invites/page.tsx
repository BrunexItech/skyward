"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";

export default function AdminInvitesPage() {
  const qc = useQueryClient();
  const { data: invites } = useQuery({ queryKey: ["admin-invites"], queryFn: authApi.listInvites });
  const { data: roles } = useQuery({ queryKey: ["admin-roles"], queryFn: authApi.listRoles });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [lastAcceptUrl, setLastAcceptUrl] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleId) {
      toast.error("Pick a role");
      return;
    }
    try {
      const invite = await authApi.createInvite({ name, email, role_id: roleId });
      toast.success(`Invite sent to ${email}`);
      setLastAcceptUrl(invite.accept_url);
      setName("");
      setEmail("");
      qc.invalidateQueries({ queryKey: ["admin-invites"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 700, margin: 0 }}>Invites</h1>
      <p style={{ color: "var(--sw-muted)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
        Bring a new staff member in and assign their role up front.
      </p>

      <form onSubmit={submit} className="sw-card" style={{ marginTop: "1.5rem", padding: "1.25rem", display: "flex", gap: "0.75rem", alignItems: "end", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 160px" }}>
          <label className="sw-label">Full name</label>
          <input className="sw-input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div style={{ flex: "1 1 220px" }}>
          <label className="sw-label">Email</label>
          <input className="sw-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div style={{ flex: "1 1 160px" }}>
          <label className="sw-label">Role</label>
          <select className="sw-input" required value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            <option value="">Select role…</option>
            {(roles || []).map((r: any) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="sw-btn-primary">Send invite</button>
      </form>

      {lastAcceptUrl && (
        <div className="sw-card" style={{ marginTop: "1rem", padding: "0.9rem 1.1rem", fontSize: "0.8rem" }}>
          No email sending is wired up yet, so share this link with them directly:
          <div style={{ marginTop: "0.4rem", wordBreak: "break-all", color: "var(--sw-red)" }}>{lastAcceptUrl}</div>
        </div>
      )}

      <div className="sw-card" style={{ marginTop: "1.5rem", overflow: "hidden" }}>
        <table style={{ width: "100%", fontSize: "0.85rem", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", color: "var(--sw-muted)", borderBottom: "1px solid var(--sw-border)" }}>
              <th style={{ padding: "0.75rem 1rem" }}>Email</th>
              <th style={{ padding: "0.75rem 1rem" }}>Status</th>
              <th style={{ padding: "0.75rem 1rem" }}>Expires</th>
            </tr>
          </thead>
          <tbody>
            {(invites || []).map((inv: any) => (
              <tr key={inv.id} style={{ borderBottom: "1px solid var(--sw-border)" }}>
                <td style={{ padding: "0.75rem 1rem" }}>{inv.email}</td>
                <td style={{ padding: "0.75rem 1rem" }}>
                  <span className="sw-badge" style={{ color: inv.accepted_at ? "#4ade80" : "var(--sw-muted)" }}>
                    {inv.accepted_at ? "Accepted" : "Pending"}
                  </span>
                </td>
                <td style={{ padding: "0.75rem 1rem", color: "var(--sw-muted)" }}>{new Date(inv.expires_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {!invites?.length && (
              <tr><td colSpan={3} style={{ padding: "1.5rem", textAlign: "center", color: "var(--sw-muted)" }}>No invites sent yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
