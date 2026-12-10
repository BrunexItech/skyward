"use client";

import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/lib/api";

export default function AdminActivityPage() {
  const { data: logs } = useQuery({ queryKey: ["admin-activity"], queryFn: authApi.listActivity });

  return (
    <div>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 700, margin: 0 }}>Activity</h1>
      <p style={{ color: "var(--sw-muted)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
        An audit trail of sensitive admin actions: logins, invites, role and status changes.
      </p>

      <div className="sw-card" style={{ marginTop: "1.5rem" }}>
        {(logs || []).map((log: any) => (
          <div key={log.id} style={{ padding: "0.85rem 1.1rem", borderBottom: "1px solid var(--sw-border)", fontSize: "0.85rem", display: "flex", justifyContent: "space-between" }}>
            <span>
              <strong>{log.actor_email || "system"}</strong>{" "}
              <span style={{ color: "var(--sw-muted)" }}>{log.action.replaceAll(".", " ").replaceAll("_", " ")}</span>
            </span>
            <span style={{ color: "var(--sw-muted)" }}>{new Date(log.created_at).toLocaleString()}</span>
          </div>
        ))}
        {!logs?.length && <div style={{ padding: "1.5rem", textAlign: "center", color: "var(--sw-muted)" }}>Nothing logged yet.</div>}
      </div>
    </div>
  );
}
