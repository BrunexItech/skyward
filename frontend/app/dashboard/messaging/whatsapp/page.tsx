"use client";

import { Smartphone } from "lucide-react";
import { BulkComposer } from "@/components/messaging/BulkComposer";
import { CampaignHistory } from "@/components/messaging/CampaignHistory";
import { WhatsAppConnect } from "@/components/messaging/WhatsAppConnect";
import { WhatsAppInbox } from "@/components/messaging/WhatsAppInbox";

export default function WhatsAppPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <Smartphone size={20} className="text-[color:var(--sw-red)]" /> WhatsApp
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Connect a number, send bulk campaigns, and reply to real conversations.
        </p>
      </div>

      <WhatsAppConnect />
      <BulkComposer channel="whatsapp" />
      <WhatsAppInbox />
      <CampaignHistory channel="whatsapp" />
    </div>
  );
}
