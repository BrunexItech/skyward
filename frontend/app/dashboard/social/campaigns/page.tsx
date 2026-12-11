"use client";

import { Megaphone } from "lucide-react";
import { CampaignsPanel } from "@/components/social/CampaignsPanel";

export default function SocialCampaignsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <Megaphone size={20} className="text-[color:var(--sw-red)]" /> Campaigns
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Group posts under a goal to drive engagement, awareness or conversions — and track progress.
        </p>
      </div>
      <CampaignsPanel />
    </div>
  );
}
