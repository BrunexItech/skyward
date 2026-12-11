"use client";

import { Mail } from "lucide-react";
import { EmailStats } from "@/components/email/EmailStats";
import { FlyerComposer } from "@/components/email/FlyerComposer";
import { CampaignHistory } from "@/components/email/CampaignHistory";

export default function EmailPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <Mail size={20} className="text-[color:var(--sw-red)]" /> Email
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Build a branded flyer and send it to a passenger segment pulled live from the CRM.
        </p>
      </div>

      <EmailStats />
      <FlyerComposer />
      <CampaignHistory />
    </div>
  );
}
