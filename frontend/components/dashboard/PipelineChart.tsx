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
    <div className="h-full rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <h3 className="text-[13px] font-semibold">Passenger Pipeline</h3>
      <p className="mt-0.5 text-[11.5px] text-[color:var(--sw-muted)]">Where every tracked passenger sits today.</p>

      <div className="mt-4 space-y-2.5">
        {pipeline.length === 0 && (
          <p className="py-6 text-center text-[12.5px] text-[color:var(--sw-muted)]">No passengers tracked yet.</p>
        )}
        {pipeline.map((p) => (
          <div key={p.stage} className="flex items-center gap-2.5">
            <span className="w-14 shrink-0 text-[11.5px] text-[color:var(--sw-muted)]">{LABELS[p.stage] || p.stage}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
              <div
                className="h-full rounded-full bg-[color:var(--sw-red)] transition-all"
                style={{ width: `${(p.count / max) * 100}%` }}
              />
            </div>
            <span className="w-5 shrink-0 text-right text-[11.5px] font-semibold">{p.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
