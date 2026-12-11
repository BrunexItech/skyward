"use client";

import { Inbox } from "lucide-react";
import { InboxPanel } from "@/components/social/InboxPanel";

export default function SocialInboxPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <Inbox size={20} className="text-[color:var(--sw-red)]" /> Social Inbox
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Comments and DMs from every connected platform, synced and replied to from one place.
        </p>
      </div>
      <InboxPanel />
    </div>
  );
}
