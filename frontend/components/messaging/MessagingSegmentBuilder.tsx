"use client";

import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { crmApi, messagingApi } from "@/lib/api";

export type Segment = {
  stage?: string;
  loyalty_tier?: string;
  preferred_route?: string;
  source?: string;
};

const STAGES = ["lead", "inquiry", "quoted", "booked", "flown", "repeat", "lapsed"];
const TIERS = ["none", "silver", "gold", "platinum"];
const SOURCES = ["social", "manual", "import", "referral"];

export function MessagingSegmentBuilder({ segment, onChange }: { segment: Segment; onChange: (s: Segment) => void }) {
  const { data: routes } = useQuery({ queryKey: ["crm-routes"], queryFn: crmApi.routes });
  const { data: preview, isFetching } = useQuery({
    queryKey: ["messaging-audience-segment", segment],
    queryFn: () => messagingApi.previewRecipients(segment),
  });

  const set = (patch: Partial<Segment>) => onChange({ ...segment, ...patch });

  return (
    <div className="sw-card p-5">
      <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold">
        <Users size={16} className="text-[color:var(--sw-red)]" /> Who gets this
      </h3>
      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
        Pulled live from the CRM. Narrow it down, then check exactly who matches before sending.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="sw-label">Pipeline stage</label>
          <select className="sw-input" value={segment.stage || ""} onChange={(e) => set({ stage: e.target.value || undefined })}>
            <option value="">Any stage</option>
            {STAGES.map((s) => (
              <option key={s} value={s} className="capitalize">{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="sw-label">Loyalty tier</label>
          <select className="sw-input" value={segment.loyalty_tier || ""} onChange={(e) => set({ loyalty_tier: e.target.value || undefined })}>
            <option value="">Any tier</option>
            {TIERS.map((t) => (
              <option key={t} value={t} className="capitalize">{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="sw-label">Preferred route</label>
          <select className="sw-input" value={segment.preferred_route || ""} onChange={(e) => set({ preferred_route: e.target.value || undefined })}>
            <option value="">Any route</option>
            {(routes?.destinations || []).map((d: string) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="sw-label">Source</label>
          <select className="sw-input" value={segment.source || ""} onChange={(e) => set({ source: e.target.value || undefined })}>
            <option value="">Any source</option>
            {SOURCES.map((s) => (
              <option key={s} value={s} className="capitalize">{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
        {isFetching && <p className="text-[13px] text-[color:var(--sw-muted)]">Checking who matches...</p>}
        {!isFetching && preview && (
          <>
            <div className="flex flex-wrap gap-5 text-[13px]">
              <span><span className="font-semibold">{preview.total_matched}</span> <span className="text-[color:var(--sw-muted)]">passengers match</span></span>
              <span><span className="font-semibold text-emerald-400">{preview.with_phone}</span> <span className="text-[color:var(--sw-muted)]">have a phone number</span></span>
            </div>
            {preview.with_phone === 0 ? (
              <p className="mt-2 text-[12.5px] text-[color:var(--sw-red)]">No one with a phone number matches this segment yet. Sending is disabled.</p>
            ) : (
              <div className="mt-3 divide-y divide-white/10">
                {preview.sample.slice(0, 5).map((r: any) => (
                  <div key={r.id} className="flex items-center justify-between py-1.5 text-[12.5px]">
                    <span>{r.name}</span>
                    <span className="text-[color:var(--sw-muted)]">{r.phone}</span>
                  </div>
                ))}
                {preview.with_phone > 5 && (
                  <div className="pt-1.5 text-[12px] text-[color:var(--sw-muted)]">and {preview.with_phone - 5} more...</div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
