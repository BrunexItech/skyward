"use client";

import { useQuery } from "@tanstack/react-query";
import { Inbox } from "lucide-react";
import { messagingApi } from "@/lib/api";

export function WhatsAppInbox() {
  const { data: messages, isLoading } = useQuery({ queryKey: ["wa-inbox"], queryFn: () => messagingApi.waInbox(30), refetchInterval: 15000 });

  return (
    <div className="sw-card p-5">
      <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold">
        <Inbox size={16} className="text-[color:var(--sw-red)]" /> Recent WhatsApp messages
      </h3>
      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
        Replies and new conversations from the connected number.
      </p>
      <div className="mt-4 divide-y divide-white/10">
        {isLoading && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Loading...</p>}
        {!isLoading && !messages?.length && (
          <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Nothing yet. Connect WhatsApp above to start receiving messages here.</p>
        )}
        {messages?.map((m: any) => (
          <div key={m.id} className="flex items-start gap-3 py-3">
            <span className={`mt-1 size-1.5 shrink-0 rounded-full ${m.direction === "in" ? "bg-emerald-400" : "bg-[color:var(--sw-muted)]"}`} />
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-medium">{m.contact_name || m.contact_phone || "Unknown"}</div>
              <div className="truncate text-[13px] text-white/80">{m.body}</div>
              <div className="mt-0.5 text-[12px] text-[color:var(--sw-muted)]">{m.direction === "in" ? "Received" : "Sent"}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
