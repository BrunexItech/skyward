"use client";

import { useQuery } from "@tanstack/react-query";
import { crmApi } from "@/lib/api";

const STAGES: { id: string; label: string; color: string }[] = [
  { id: "lead", label: "Lead", color: "var(--sw-muted)" },
  { id: "inquiry", label: "Inquiry", color: "#38bdf8" },
  { id: "quoted", label: "Quoted", color: "#facc15" },
  { id: "booked", label: "Booked", color: "#4ade80" },
  { id: "flown", label: "Flown", color: "#4ade80" },
  { id: "repeat", label: "Repeat", color: "#a78bfa" },
  { id: "lapsed", label: "Lapsed", color: "var(--sw-red)" },
];

export function CrmPipeline({ active, onPick }: { active?: string; onPick: (stage?: string) => void }) {
  const { data, isLoading } = useQuery({ queryKey: ["crm-stats"], queryFn: crmApi.stats });

  if (isLoading) {
    return <div className="h-[78px] animate-pulse rounded-xl border border-white/10 bg-white/[0.02]" />;
  }

  const pipeline = data?.pipeline || [];
  const countByStage = Object.fromEntries(pipeline.map((p: any) => [p.stage, p.count]));
  const total = pipeline.reduce((n: number, p: any) => n + p.count, 0);

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[color:var(--sw-muted)]">Pipeline</span>
        <span className="text-[10.5px] text-[color:var(--sw-muted)]">{total} passengers</span>
      </div>

      <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.04]">
        {total > 0 &&
          STAGES.map((st) => {
            const n = countByStage[st.id] || 0;
            if (!n) return null;
            return <div key={st.id} style={{ width: `${(n / total) * 100}%`, background: st.color }} title={`${st.label}: ${n}`} />;
          })}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {STAGES.map((st) => {
          const n = countByStage[st.id] || 0;
          const isActive = active === st.id;
          return (
            <button
              key={st.id}
              onClick={() => onPick(isActive ? undefined : st.id)}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition-colors ${
                isActive ? "border-current" : "border-white/10 hover:border-white/25"
              }`}
              style={isActive ? { color: st.color } : undefined}
            >
              <span className="size-2 rounded-full" style={{ background: st.color }} />
              <span className={isActive ? "font-semibold" : "text-[color:var(--sw-muted)]"}>{st.label}</span>
              <span className="font-mono font-semibold text-[color:var(--sw-muted)]">{n}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
