"use client";

import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { crmApi } from "@/lib/api";

export type Segment = {
  stage?: string;
  loyalty_tier?: string;
  preferred_route?: string;
  source?: string;
};

const STAGES = ["lead", "inquiry", "quoted", "booked", "flown", "repeat", "lapsed"];
const TIERS = ["none", "silver", "gold", "platinum"];
const SOURCES = ["social", "manual", "import", "referral"];

export function SegmentBuilder({ segment, onChange }: { segment: Segment; onChange: (s: Segment) => void }) {
  const { data: routes } = useQuery({ queryKey: ["crm-routes"], queryFn: crmApi.routes });
  const { data: preview, isFetching } = useQuery({
    queryKey: ["audience-segment", segment],
    queryFn: () => crmApi.audienceSegment(segment),
  });

  const set = (patch: Partial<Segment>) => onChange({ ...segment, ...patch });
  const pill = "sw-input w-auto! rounded-full! px-3! py-1.5! text-[12px]!";

  return (
    <div className="sw-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[0.9rem] font-semibold">
          <Users size={15} className="text-[color:var(--sw-red)]" /> Who gets this
        </h3>
        {isFetching ? (
          <span className="text-[12px] text-[color:var(--sw-muted)]">Checking...</span>
        ) : preview ? (
          preview.with_email === 0 ? (
            <span className="text-[12px] font-medium text-[color:var(--sw-red)]">No matches with an email</span>
          ) : (
            <span className="text-[12px]">
              <span className="font-semibold">{preview.total_matched}</span>
              <span className="text-[color:var(--sw-muted)]"> match · </span>
              <span className="font-semibold text-emerald-400">{preview.with_email}</span>
              <span className="text-[color:var(--sw-muted)]"> with email</span>
            </span>
          )
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <select className={pill} value={segment.stage || ""} onChange={(e) => set({ stage: e.target.value || undefined })}>
          <option value="">Any stage</option>
          {STAGES.map((s) => (
            <option key={s} value={s} className="capitalize">{s}</option>
          ))}
        </select>
        <select className={pill} value={segment.loyalty_tier || ""} onChange={(e) => set({ loyalty_tier: e.target.value || undefined })}>
          <option value="">Any tier</option>
          {TIERS.map((t) => (
            <option key={t} value={t} className="capitalize">{t}</option>
          ))}
        </select>
        <select className={pill} value={segment.preferred_route || ""} onChange={(e) => set({ preferred_route: e.target.value || undefined })}>
          <option value="">Any route</option>
          {(routes?.destinations || []).map((d: string) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select className={pill} value={segment.source || ""} onChange={(e) => set({ source: e.target.value || undefined })}>
          <option value="">Any source</option>
          {SOURCES.map((s) => (
            <option key={s} value={s} className="capitalize">{s}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
