"use client";

import { useQuery } from "@tanstack/react-query";
import { Send, CheckCircle2, AlertTriangle } from "lucide-react";
import { emailApi } from "@/lib/api";

export function EmailStats() {
  const { data: campaigns, isLoading } = useQuery({ queryKey: ["email-campaigns"], queryFn: emailApi.listCampaigns });

  const totalCampaigns = campaigns?.length ?? 0;
  const totalSent = campaigns?.reduce((n: number, c: any) => n + (c.sent_count || 0), 0) ?? 0;
  const totalFailed = campaigns?.reduce((n: number, c: any) => n + (c.failed_count || 0), 0) ?? 0;

  const cards = [
    { label: "Campaigns", value: totalCampaigns, icon: Send, color: "#38bdf8" },
    { label: "Delivered", value: totalSent, icon: CheckCircle2, color: "#4ade80" },
    { label: "Failed", value: totalFailed, icon: AlertTriangle, color: totalFailed ? "var(--sw-red)" : "var(--sw-muted)" },
  ];

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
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
            {isLoading ? <span className="inline-block h-[19px] w-10 animate-pulse rounded bg-white/10" /> : c.value}
          </div>
        </div>
      ))}
    </div>
  );
}
