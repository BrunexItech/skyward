"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ChevronDown, ChevronUp, Clock, XCircle } from "lucide-react";
import { messagingApi } from "@/lib/api";

const STATUS_STYLE: Record<string, { icon: any; className: string; label: string }> = {
  sending: { icon: Clock, className: "text-[color:var(--sw-muted)]", label: "Sending" },
  completed: { icon: CheckCircle2, className: "text-emerald-400", label: "Completed" },
  failed: { icon: XCircle, className: "text-[color:var(--sw-red)]", label: "Failed" },
};

export function CampaignHistory({ channel }: { channel: "whatsapp" | "sms" }) {
  const { data: campaigns, isLoading } = useQuery({
    queryKey: ["messaging-campaigns", channel],
    queryFn: () => messagingApi.listCampaigns(channel),
  });
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="sw-card p-5">
      <h3 className="text-[0.95rem] font-semibold">Campaign history</h3>
      <div className="mt-3 divide-y divide-white/10">
        {isLoading && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Loading...</p>}
        {!isLoading && !campaigns?.length && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">No campaigns sent yet.</p>}
        {campaigns?.map((c: any) => {
          const style = STATUS_STYLE[c.status] || STATUS_STYLE.sending;
          const Icon = style.icon;
          const isOpen = expanded === c.id;
          return (
            <div key={c.id} className="py-3">
              <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setExpanded(isOpen ? null : c.id)}>
                <div className="flex items-start gap-2.5">
                  <Icon size={16} className={`mt-0.5 shrink-0 ${style.className}`} />
                  <div>
                    <div className="text-[13.5px] font-medium">{c.name}</div>
                    <div className="mt-0.5 text-[12px] text-[color:var(--sw-muted)]">
                      {style.label} · {c.sent_count}/{c.recipient_count} sent
                      {c.failed_count ? ` · ${c.failed_count} failed` : ""}
                    </div>
                  </div>
                </div>
                {isOpen ? <ChevronUp size={16} className="text-[color:var(--sw-muted)]" /> : <ChevronDown size={16} className="text-[color:var(--sw-muted)]" />}
              </button>
              {isOpen && <CampaignSends campaignId={c.id} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CampaignSends({ campaignId }: { campaignId: string }) {
  const { data: sends, isLoading } = useQuery({ queryKey: ["messaging-sends", campaignId], queryFn: () => messagingApi.listSends(campaignId) });
  return (
    <div className="mt-3 ml-6 space-y-1.5 border-l border-white/10 pl-4">
      {isLoading && <p className="text-[12.5px] text-[color:var(--sw-muted)]">Loading recipients...</p>}
      {sends?.map((s: any) => (
        <div key={s.id} className="flex items-center justify-between text-[12.5px]">
          <span>{s.recipient_name || s.recipient_phone}</span>
          <span className={s.status === "sent" ? "text-emerald-400" : s.status === "failed" ? "text-[color:var(--sw-red)]" : "text-[color:var(--sw-muted)]"}>
            {s.status}{s.error ? " (see error)" : ""}
          </span>
        </div>
      ))}
    </div>
  );
}
