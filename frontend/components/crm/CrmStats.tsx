"use client";

import { useQuery } from "@tanstack/react-query";
import { Users, UserPlus, PlaneTakeoff } from "lucide-react";
import { crmApi } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";

export function CrmStats() {
  const { data, isLoading } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats });

  const cards = [
    { label: "Total Passengers", value: data?.total_passengers, icon: Users },
    { label: "New Leads (7d)", value: data?.new_leads_7d, icon: UserPlus },
    { label: "Booked This Month", value: data?.booked_this_month, icon: PlaneTakeoff },
  ];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
      {cards.map((c) => (
        <div key={c.label} className="sw-kpi-card min-w-0">
          <div className="relative z-10 flex items-start justify-between">
            <span className="text-[12.5px] font-medium text-[color:var(--sw-muted)]">{c.label}</span>
            <span className="sw-icon-chip size-9">
              <c.icon size={16} />
            </span>
          </div>
          <div className="relative z-10 mt-4 flex h-[2rem] items-center font-[family-name:var(--font-display)] text-[1.7rem] font-bold">
            {isLoading ? <Spinner size="sm" /> : c.value ?? 0}
          </div>
        </div>
      ))}
    </div>
  );
}
