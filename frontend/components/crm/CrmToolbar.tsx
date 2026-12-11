"use client";

import { FileSpreadsheet, Plus, Search } from "lucide-react";
import type { CustomerFilters } from "@/lib/api";

export function CrmToolbar({
  filters,
  onChange,
  onAdd,
  onImport,
}: {
  filters: CustomerFilters;
  onChange: (p: Partial<CustomerFilters>) => void;
  onAdd: () => void;
  onImport: () => void;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center" }}>
      <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 320, minWidth: 0 }}>
        <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--sw-muted)" }} />
        <input
          className="sw-input"
          style={{ paddingLeft: "2rem" }}
          placeholder="Search passengers…"
          value={filters.q || ""}
          onChange={(e) => onChange({ q: e.target.value, offset: 0 })}
        />
      </div>
      <div style={{ flex: 1 }} />
      <button className="sw-btn-secondary" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }} onClick={onImport}>
        <FileSpreadsheet size={15} /> Import CSV
      </button>
      <button className="sw-btn-primary" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }} onClick={onAdd}>
        <Plus size={15} /> Add Passenger
      </button>
    </div>
  );
}
