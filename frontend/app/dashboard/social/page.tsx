"use client";

import { Megaphone } from "lucide-react";
import { Composer } from "@/components/social/Composer";
import { PostsHistory } from "@/components/social/PostsHistory";

export default function SocialPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <Megaphone size={20} className="text-[color:var(--sw-red)]" /> Social
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Post to Skyward's social accounts and turn booking inquiries from comments and DMs into CRM leads.
        </p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Composer />
        <PostsHistory />
      </div>
    </div>
  );
}
