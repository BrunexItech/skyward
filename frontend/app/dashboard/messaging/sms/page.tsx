"use client";

import { useQuery } from "@tanstack/react-query";
import { MessageSquareText } from "lucide-react";
import { BulkComposer } from "@/components/messaging/BulkComposer";
import { CampaignHistory } from "@/components/messaging/CampaignHistory";
import { messagingApi } from "@/lib/api";

function Tile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <span className="absolute -right-3 -top-3 size-14 rounded-full opacity-[0.14] blur-2xl" style={{ background: color }} />
      <div className="text-[10.5px] font-medium uppercase tracking-wide text-[color:var(--sw-muted)]">{label}</div>
      <div className="mt-1 text-[19px] font-bold" style={{ color }}>{value}</div>
    </div>
  );
}

export default function SmsPage() {
  const { data: campaigns } = useQuery({ queryKey: ["messaging-campaigns", "sms"], queryFn: () => messagingApi.listCampaigns("sms") });
  const all = campaigns || [];
  const delivered = all.reduce((sum: number, c: any) => sum + (c.sent_count || 0), 0);
  const failed = all.reduce((sum: number, c: any) => sum + (c.failed_count || 0), 0);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <MessageSquareText size={20} className="text-[color:var(--sw-red)]" /> Bulk SMS
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Send SMS campaigns to your phone books, leads and passengers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Tile label="SMS campaigns" value={all.length} color="#60a5fa" />
        <Tile label="Delivered" value={delivered} color="#34d399" />
        <Tile label="Failed" value={failed} color="var(--sw-red)" />
      </div>

      <div className="grid items-start grid-cols-1 gap-5 xl:grid-cols-[1.3fr_1fr]">
        <BulkComposer channel="sms" />
        <CampaignHistory channel="sms" />
      </div>
    </div>
  );
}
