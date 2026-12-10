"use client";

import { useQuery } from "@tanstack/react-query";
import { Users, UserPlus, PlaneTakeoff, Radar } from "lucide-react";
import { crmApi } from "@/lib/api";

export function OverviewKpis() {
  const { data: stats } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats });
  const { data: leads } = useQuery({ queryKey: ["social-leads-summary"], queryFn: crmApi.socialLeadsSummary });

  const cards = [
    { label: "Total Passengers", value: stats?.total_passengers, icon: Users },
    { label: "New Leads (7d)", value: stats?.new_leads_7d, icon: UserPlus },
    { label: "Booked This Month", value: stats?.booked_this_month, icon: PlaneTakeoff },
    { label: "New Social Leads", value: leads?.new, icon: Radar },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="sw-kpi-card">
          <div className="relative z-10 flex items-start justify-between">
            <span className="text-[12.5px] font-medium text-[color:var(--sw-muted)]">{c.label}</span>
            <span className="sw-icon-chip size-9">
              <c.icon size={16} />
            </span>
          </div>
          <div className="relative z-10 mt-4 font-[family-name:var(--font-display)] text-[1.95rem] font-bold">
            {c.value ?? <span className="text-[color:var(--sw-muted)]">0</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
