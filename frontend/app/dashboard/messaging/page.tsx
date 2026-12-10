"use client";

import { useState } from "react";
import { MessageCircle, Smartphone, MessageSquareText } from "lucide-react";
import { BulkComposer } from "@/components/messaging/BulkComposer";
import { CampaignHistory } from "@/components/messaging/CampaignHistory";
import { WhatsAppConnect } from "@/components/messaging/WhatsAppConnect";
import { WhatsAppInbox } from "@/components/messaging/WhatsAppInbox";

type Tab = "whatsapp" | "sms";

export default function MessagingPage() {
  const [tab, setTab] = useState<Tab>("whatsapp");

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <MessageCircle size={20} className="text-[color:var(--sw-red)]" /> Messaging
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Bulk WhatsApp and SMS to a passenger segment pulled live from the CRM.
        </p>
      </div>

      <div className="flex gap-2 border-b border-white/10 pb-px">
        <button
          onClick={() => setTab("whatsapp")}
          className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-[13px] font-medium transition ${
            tab === "whatsapp" ? "border-[color:var(--sw-red)] text-white" : "border-transparent text-[color:var(--sw-muted)] hover:text-white"
          }`}
        >
          <Smartphone size={14} /> WhatsApp
        </button>
        <button
          onClick={() => setTab("sms")}
          className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-[13px] font-medium transition ${
            tab === "sms" ? "border-[color:var(--sw-red)] text-white" : "border-transparent text-[color:var(--sw-muted)] hover:text-white"
          }`}
        >
          <MessageSquareText size={14} /> SMS
        </button>
      </div>

      {tab === "whatsapp" ? (
        <>
          <WhatsAppConnect />
          <BulkComposer channel="whatsapp" />
          <WhatsAppInbox />
          <CampaignHistory channel="whatsapp" />
        </>
      ) : (
        <>
          <BulkComposer channel="sms" />
          <CampaignHistory channel="sms" />
        </>
      )}
    </div>
  );
}
