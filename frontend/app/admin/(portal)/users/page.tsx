"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const { data: users } = useQuery({ queryKey: ["admin-users"], queryFn: authApi.listUsers });
  const { data: roles } = useQuery({ queryKey: ["admin-roles"], queryFn: authApi.listRoles });

  const changeRole = async (userId: string, roleId: string) => {
    try {
      await authApi.changeUserRole(userId, roleId);
      toast.success("Role updated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const toggleStatus = async (userId: string, current: string) => {
    const next = current === "suspended" ? "active" : "suspended";
    try {
      await authApi.setUserStatus(userId, next);
      toast.success(next === "suspended" ? "User suspended" : "User reactivated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 700, margin: 0 }}>Users</h1>
      <p style={{ color: "var(--sw-muted)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
        Staff accounts and the rights each one has.
      </p>

      <div className="sw-card" style={{ marginTop: "1.5rem", overflow: "hidden" }}>
        <table style={{ width: "100%", fontSize: "0.85rem", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", color: "var(--sw-muted)", borderBottom: "1px solid var(--sw-border)" }}>
              <th style={{ padding: "0.75rem 1rem" }}>Name</th>
              <th style={{ padding: "0.75rem 1rem" }}>Email</th>
              <th style={{ padding: "0.75rem 1rem" }}>Role</th>
              <th style={{ padding: "0.75rem 1rem" }}>Status</th>
              <th style={{ padding: "0.75rem 1rem" }}></th>
            </tr>
          </thead>
          <tbody>
            {(users || []).map((u: any) => (
              <tr key={u.id} style={{ borderBottom: "1px solid var(--sw-border)" }}>
                <td style={{ padding: "0.75rem 1rem" }}>{u.name}</td>
                <td style={{ padding: "0.75rem 1rem", color: "var(--sw-muted)" }}>{u.email}</td>
                <td style={{ padding: "0.75rem 1rem" }}>
                  <select
                    className="sw-input"
                    style={{ padding: "0.3rem 0.5rem", width: "auto" }}
                    value={u.role.id}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                  >
                    {(roles || []).map((r: any) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </td>
                <td style={{ padding: "0.75rem 1rem" }}>
                  <span className="sw-badge" style={{ color: u.status === "active" ? "#4ade80" : u.status === "suspended" ? "var(--sw-red)" : "var(--sw-muted)" }}>
                    {u.status}
                  </span>
                </td>
                <td style={{ padding: "0.75rem 1rem", textAlign: "right" }}>
                  <button className="sw-btn-secondary" style={{ padding: "0.3rem 0.7rem", fontSize: "0.75rem" }} onClick={() => toggleStatus(u.id, u.status)}>
                    {u.status === "suspended" ? "Reactivate" : "Suspend"}
                  </button>
                </td>
              </tr>
            ))}
            {!users?.length && (
              <tr><td colSpan={5} style={{ padding: "1.5rem", textAlign: "center", color: "var(--sw-muted)" }}>No users yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
