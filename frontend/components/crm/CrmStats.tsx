"use client";

import { useQuery } from "@tanstack/react-query";
import { Users, UserPlus, PlaneTakeoff } from "lucide-react";
import { crmApi } from "@/lib/api";

export function CrmStats() {
  const { data, isLoading } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats });

  const cards = [
    { label: "Total Passengers", value: data?.total_passengers, icon: Users, color: "#38bdf8" },
    { label: "New Leads (7d)", value: data?.new_leads_7d, icon: UserPlus, color: "#a78bfa" },
    { label: "Booked This Month", value: data?.booked_this_month, icon: PlaneTakeoff, color: "#4ade80" },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {cards.map((c) => (
        <div key={c.label} className="relative min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-3">
          <span
            className="pointer-events-none absolute -right-3 -top-3 size-14 rounded-full opacity-[0.14] blur-2xl"
            style={{ background: c.color }}
          />
          <div className="relative z-10 mb-1 flex items-center gap-1.5 text-[10.5px] font-medium text-[color:var(--sw-muted)]">
            <c.icon size={13} style={{ color: c.color }} className="shrink-0" />
            <span className="truncate">{c.label}</span>
          </div>
          <div className="relative z-10 text-[19px] font-bold leading-none" style={{ color: c.color }}>
            {isLoading ? <span className="inline-block h-[19px] w-10 animate-pulse rounded bg-white/10" /> : c.value ?? 0}
          </div>
        </div>
      ))}
    </div>
  );
}
