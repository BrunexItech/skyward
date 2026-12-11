"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, Send } from "lucide-react";
import toast from "react-hot-toast";
import { messagingApi } from "@/lib/api";

type Conversation = {
  jid: string;
  name: string;
  phone: string | null;
  messages: any[];
  lastAt: string;
};

export function WhatsAppInbox() {
  const qc = useQueryClient();
  const { data: messages, isLoading } = useQuery({ queryKey: ["wa-inbox"], queryFn: () => messagingApi.waInbox(100), refetchInterval: 15000 });
  const [openJid, setOpenJid] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  const conversations = useMemo<Conversation[]>(() => {
    const byJid = new Map<string, Conversation>();
    for (const m of messages || []) {
      const existing = byJid.get(m.contact_jid);
      if (existing) {
        existing.messages.push(m);
        if (m.contact_name) existing.name = m.contact_name;
        if (m.contact_phone) existing.phone = m.contact_phone;
      } else {
        byJid.set(m.contact_jid, {
          jid: m.contact_jid,
          name: m.contact_name || m.contact_phone || "Unknown",
          phone: m.contact_phone,
          messages: [m],
          lastAt: m.occurred_at,
        });
      }
    }
    return Array.from(byJid.values()).sort((a, b) => (b.lastAt || "").localeCompare(a.lastAt || ""));
  }, [messages]);

  const sendReply = useMutation({
    mutationFn: (jid: string) => messagingApi.waReply(jid, reply.trim()),
    onSuccess: () => {
      setReply("");
      qc.invalidateQueries({ queryKey: ["wa-inbox"] });
    },
    onError: (e: any) => toast.error(e.message || "Could not send reply"),
  });

  return (
    <div className="sw-card p-5">
      <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold">
        <Inbox size={16} className="text-[color:var(--sw-red)]" /> WhatsApp conversations
      </h3>
      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
        Every inbound and outbound message on the connected number. Open a conversation to reply.
      </p>
      <div className="mt-4 divide-y divide-white/10">
        {isLoading && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Loading...</p>}
        {!isLoading && !conversations.length && (
          <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Nothing yet. Connect WhatsApp above to start receiving messages here.</p>
        )}
        {conversations.map((c) => {
          const isOpen = openJid === c.jid;
          const sorted = [...c.messages].sort((a, b) => (a.occurred_at || "").localeCompare(b.occurred_at || ""));
          const last = sorted[sorted.length - 1];
          return (
            <div key={c.jid} className="py-3">
              <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setOpenJid(isOpen ? null : c.jid)}>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-medium">{c.name}</div>
                  <div className="mt-0.5 truncate text-[13px] text-white/70">
                    {last?.direction === "out" ? "You: " : ""}{last?.body}
                  </div>
                </div>
                <span className="mt-0.5 shrink-0 text-[11px] text-[color:var(--sw-muted)]">{sorted.length}</span>
              </button>
              {isOpen && (
                <div className="mt-3 ml-2 space-y-2 border-l border-white/10 pl-4">
                  <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                    {sorted.map((m) => (
                      <div key={m.id} className={`flex ${m.direction === "out" ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[85%] rounded-lg px-3 py-1.5 text-[13px] ${
                            m.direction === "out" ? "bg-[color:var(--sw-red)]/20 text-white" : "bg-white/10 text-white/90"
                          }`}
                        >
                          {m.body}
                        </div>
                      </div>
                    ))}
                  </div>
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!reply.trim()) return;
                      sendReply.mutate(c.jid);
                    }}
                  >
                    <input
                      className="sw-input flex-1"
                      placeholder="Type a reply..."
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                    />
                    <button type="submit" className="sw-btn-primary px-3" disabled={sendReply.isPending || !reply.trim()}>
                      <Send size={14} />
                    </button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
