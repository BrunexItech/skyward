"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { crmApi } from "@/lib/api";

export function AddPassengerDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: routes } = useQuery({ queryKey: ["routes"], queryFn: crmApi.routes });
  const [form, setForm] = useState({ name: "", email: "", phone: "", preferred_route: "", source: "manual" });
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await crmApi.createPassenger(form);
      toast.success("Passenger added");
      qc.invalidateQueries({ queryKey: ["passengers"] });
      qc.invalidateQueries({ queryKey: ["crm-stats"] });
      setForm({ name: "", email: "", phone: "", preferred_route: "", source: "manual" });
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }} onClick={onClose}>
      <div className="sw-card" style={{ width: "100%", maxWidth: 420, padding: "1.75rem" }} onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>Add Passenger</h2>
        <form onSubmit={submit} style={{ marginTop: "1.25rem", display: "flex", flexDirection: "column", gap: "0.9rem" }}>
          <div>
            <label className="sw-label">Full name</label>
            <input className="sw-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <div style={{ flex: 1 }}>
              <label className="sw-label">Email</label>
              <input className="sw-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div style={{ flex: 1 }}>
              <label className="sw-label">Phone</label>
              <input className="sw-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="sw-label">Preferred route</label>
            <select className="sw-input" value={form.preferred_route} onChange={(e) => setForm({ ...form, preferred_route: e.target.value })}>
              <option value="">None</option>
              {(routes?.destinations || []).map((d: string) => (
                <option key={d} value={`Nairobi - ${d}`}>Nairobi - {d}</option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.5rem" }}>
            <button type="button" className="sw-btn-secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
            <button type="submit" className="sw-btn-primary" style={{ flex: 1 }} disabled={submitting}>
              {submitting ? "Adding…" : "Add passenger"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
