"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";

const ALL_PERMISSIONS = ["admin:*", "crm:read", "crm:write", "social:read", "social:write", "email:write", "messaging:read", "messaging:write"];

export default function AdminRolesPage() {
  const qc = useQueryClient();
  const { data: roles } = useQuery({ queryKey: ["admin-roles"], queryFn: authApi.listRoles });
  const [editing, setEditing] = useState<string | null>(null);
  const [perms, setPerms] = useState<string[]>([]);

  const startEdit = (role: any) => {
    setEditing(role.id);
    setPerms(role.permissions);
  };

  const togglePerm = (p: string) => {
    setPerms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const save = async (roleId: string) => {
    try {
      await authApi.updateRole(roleId, { permissions: perms });
      toast.success("Permissions updated");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-roles"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 700, margin: 0 }}>Roles & Permissions</h1>
      <p style={{ color: "var(--sw-muted)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
        Define what each role can see and do. The Super Admin role's permissions are fixed.
      </p>

      <div style={{ marginTop: "1.5rem", display: "grid", gap: "0.75rem" }}>
        {(roles || []).map((role: any) => (
          <div key={role.id} className="sw-card" style={{ padding: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700 }}>{role.name}</h3>
                <p style={{ color: "var(--sw-muted)", fontSize: "0.8rem", margin: "0.2rem 0 0" }}>{role.description}</p>
              </div>
              {role.slug !== "super_admin" && editing !== role.id && (
                <button className="sw-btn-secondary" style={{ padding: "0.3rem 0.7rem", fontSize: "0.75rem" }} onClick={() => startEdit(role)}>
                  Edit
                </button>
              )}
            </div>

            {editing === role.id ? (
              <div style={{ marginTop: "0.9rem" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {ALL_PERMISSIONS.filter((p) => p !== "admin:*").map((p) => (
                    <label key={p} className="sw-badge" style={{ cursor: "pointer", background: perms.includes(p) ? "var(--sw-red)" : undefined, color: perms.includes(p) ? "white" : undefined }}>
                      <input type="checkbox" checked={perms.includes(p)} onChange={() => togglePerm(p)} style={{ display: "none" }} />
                      {p}
                    </label>
                  ))}
                </div>
                <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.9rem" }}>
                  <button className="sw-btn-primary" style={{ padding: "0.35rem 0.8rem", fontSize: "0.75rem" }} onClick={() => save(role.id)}>Save</button>
                  <button className="sw-btn-secondary" style={{ padding: "0.35rem 0.8rem", fontSize: "0.75rem" }} onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.75rem" }}>
                {role.permissions.map((p: string) => (
                  <span key={p} className="sw-badge">{p}</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
