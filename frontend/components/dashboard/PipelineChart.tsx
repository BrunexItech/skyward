"use client";

import { useQuery } from "@tanstack/react-query";
import { crmApi } from "@/lib/api";

const LABELS: Record<string, string> = {
  lead: "Lead", inquiry: "Inquiry", quoted: "Quoted", booked: "Booked",
  flown: "Flown", repeat: "Repeat", lapsed: "Lapsed",
};

export function PipelineChart() {
  const { data } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats });
  const pipeline: { stage: string; count: number }[] = data?.pipeline || [];
  const max = Math.max(1, ...pipeline.map((p) => p.count));

  return (
    <div className="sw-card p-6">
      <h3 className="text-[0.95rem] font-semibold">Passenger Pipeline</h3>
      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">Where every tracked passenger sits today.</p>

      <div className="mt-6 space-y-3.5">
        {pipeline.length === 0 && (
          <p className="py-6 text-center text-[13px] text-[color:var(--sw-muted)]">No passengers tracked yet.</p>
        )}
        {pipeline.map((p) => (
          <div key={p.stage} className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-[12.5px] text-[color:var(--sw-muted)]">{LABELS[p.stage] || p.stage}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
              <div
                className="h-full rounded-full bg-[color:var(--sw-red)] transition-all"
                style={{ width: `${(p.count / max) * 100}%` }}
              />
            </div>
            <span className="w-6 shrink-0 text-right text-[12.5px] font-semibold">{p.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
