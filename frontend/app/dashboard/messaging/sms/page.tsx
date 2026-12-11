"use client";

import { MessageSquareText } from "lucide-react";
import { BulkComposer } from "@/components/messaging/BulkComposer";
import { CampaignHistory } from "@/components/messaging/CampaignHistory";

export default function SmsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <MessageSquareText size={20} className="text-[color:var(--sw-red)]" /> Bulk SMS
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Send SMS to a passenger segment pulled live from the CRM.
        </p>
      </div>

      <BulkComposer channel="sms" />
      <CampaignHistory channel="sms" />
    </div>
  );
}
