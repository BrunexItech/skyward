"use client";

import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { crmApi } from "@/lib/api";
import type { ManualRecipient } from "./ManualRecipients";
import type { Segment } from "./SegmentBuilder";

export function RecipientsPreview({
  source, segment, manualRecipients,
}: {
  source: "segment" | "manual";
  segment: Segment;
  manualRecipients: ManualRecipient[];
}) {
  const { data: preview, isFetching } = useQuery({
    queryKey: ["audience-segment", segment],
    queryFn: () => crmApi.audienceSegment(segment),
    enabled: source === "segment",
  });

  const sample = source === "segment" ? (preview?.sample || []) : manualRecipients.map((r, i) => ({ id: String(i), name: r.name || r.email, email: r.email }));
  const total = source === "segment" ? (preview?.with_email ?? 0) : manualRecipients.length;

  return (
    <div className="sw-card p-4">
      <h3 className="flex items-center gap-2 text-[13px] font-semibold">
        <Users size={14} className="text-[color:var(--sw-red)]" /> Recipients
      </h3>
      {source === "segment" && isFetching ? (
        <p className="mt-2 text-[12.5px] text-[color:var(--sw-muted)]">Checking who matches...</p>
      ) : (
        <>
          <p className="mt-1 text-[12px] text-[color:var(--sw-muted)]">
            <span className="font-semibold text-emerald-400">{total}</span> will receive this email
          </p>
          <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
            {sample.slice(0, 12).map((r: any) => (
              <div key={r.id} className="text-[12px]">
                <div className="truncate font-medium">{r.name}</div>
                <div className="truncate text-[11px] text-[color:var(--sw-muted)]">{r.email}</div>
              </div>
            ))}
            {!sample.length && (
              <p className="text-[12px] text-[color:var(--sw-muted)]">
                {source === "segment" ? "No one matches this segment yet." : "Add recipients below to see them here."}
              </p>
            )}
            {total > 12 && <p className="text-[11.5px] text-[color:var(--sw-muted)]">+ {total - 12} more</p>}
          </div>
        </>
      )}
    </div>
  );
}
