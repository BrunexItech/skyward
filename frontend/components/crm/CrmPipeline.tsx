"use client";

import { useQuery } from "@tanstack/react-query";
import { crmApi } from "@/lib/api";

const LABELS: Record<string, string> = {
  lead: "Lead", inquiry: "Inquiry", quoted: "Quoted", booked: "Booked",
  flown: "Flown", repeat: "Repeat", lapsed: "Lapsed",
};

export function CrmPipeline({ active, onPick }: { active?: string; onPick: (stage?: string) => void }) {
  const { data } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats });

  return (
    <div className="flex gap-2.5 overflow-x-auto pb-1">
      <button
        onClick={() => onPick(undefined)}
        className={`sw-card sw-card-interactive min-w-[112px] shrink-0 px-4 py-3 text-left transition-colors ${
          !active ? "border-[color:var(--sw-red)]/60" : ""
        }`}
      >
        <div className="text-[11.5px] font-medium text-[color:var(--sw-muted)]">All</div>
        <div className="mt-0.5 text-[1.15rem] font-bold">{data?.total_passengers ?? 0}</div>
      </button>
      {(data?.pipeline || []).map((p: any) => (
        <button
          key={p.stage}
          onClick={() => onPick(p.stage)}
          className={`sw-card sw-card-interactive min-w-[112px] shrink-0 px-4 py-3 text-left transition-colors ${
            active === p.stage ? "border-[color:var(--sw-red)]/60" : ""
          }`}
        >
          <div className="text-[11.5px] font-medium text-[color:var(--sw-muted)]">{LABELS[p.stage] || p.stage}</div>
          <div className="mt-0.5 text-[1.15rem] font-bold">{p.count}</div>
        </button>
      ))}
    </div>
  );
}
