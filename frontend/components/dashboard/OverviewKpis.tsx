"use client";

import { useQuery } from "@tanstack/react-query";
import { Users, UserPlus, PlaneTakeoff, Radar } from "lucide-react";
import { crmApi } from "@/lib/api";

export function OverviewKpis() {
  const { data: stats, isLoading } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats });
  const { data: leads } = useQuery({ queryKey: ["social-leads-summary"], queryFn: crmApi.socialLeadsSummary });

  const cards = [
    { label: "Total Passengers", value: stats?.total_passengers, icon: Users, color: "#38bdf8" },
    { label: "New Leads (7d)", value: stats?.new_leads_7d, icon: UserPlus, color: "#a78bfa" },
    { label: "Booked This Month", value: stats?.booked_this_month, icon: PlaneTakeoff, color: "#4ade80" },
    { label: "New Social Leads", value: leads?.new, icon: Radar, color: "var(--sw-red)" },
  ];

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[color:var(--sw-muted)]">Last 30 days</span>
        <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-400">
          <span className="size-1.5 rounded-full bg-emerald-400" /> Live data
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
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
    </div>
  );
}
