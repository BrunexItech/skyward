"use client";

import { useState } from "react";
import { MessageSquareText, Smartphone } from "lucide-react";
import { BulkComposer } from "@/components/messaging/BulkComposer";
import { CampaignHistory } from "@/components/messaging/CampaignHistory";
import { WhatsAppConnect } from "@/components/messaging/WhatsAppConnect";
import { WhatsAppInbox } from "@/components/messaging/WhatsAppInbox";

type Tab = "conversations" | "campaigns";

export default function WhatsAppPage() {
  const [tab, setTab] = useState<Tab>("conversations");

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

      <div className="flex gap-1 rounded-lg border border-white/10 p-1 text-[12.5px] w-fit">
        {([
          ["conversations", "Conversations"],
          ["campaigns", "Campaigns"],
        ] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-medium transition-colors ${
              tab === key ? "bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "text-[color:var(--sw-muted)]"
            }`}
          >
            <MessageSquareText size={13} /> {label}
          </button>
        ))}
      </div>

      {tab === "conversations" ? (
        <WhatsAppInbox />
      ) : (
        <div className="flex flex-col gap-5">
          <BulkComposer channel="whatsapp" />
          <CampaignHistory channel="whatsapp" />
        </div>
      )}
    </div>
  );
}
