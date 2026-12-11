"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Search, Send } from "lucide-react";
import toast from "react-hot-toast";
import { messagingApi } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";

type Conversation = {
  jid: string;
  name: string;
  phone: string | null;
  messages: any[];
  lastAt: string;
};

function timeAgo(iso: string) {
  if (!iso) return "";
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / 86400000);
  if (days >= 1) return `${days}d ago`;
  const hours = Math.floor(diffMs / 3600000);
  if (hours >= 1) return `${hours}h ago`;
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  return `${mins}m ago`;
}

export function WhatsAppInbox() {
  const qc = useQueryClient();
  const { data: messages, isLoading } = useQuery({ queryKey: ["wa-inbox"], queryFn: () => messagingApi.waInbox(200), refetchInterval: 15000 });
  const [activeJid, setActiveJid] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");

  const conversations = useMemo<Conversation[]>(() => {
    const byJid = new Map<string, Conversation>();
    for (const m of messages || []) {
      const existing = byJid.get(m.contact_jid);
      if (existing) {
        existing.messages.push(m);
        if (m.contact_name) existing.name = m.contact_name;
        if (m.contact_phone) existing.phone = m.contact_phone;
        if ((m.occurred_at || "") > (existing.lastAt || "")) existing.lastAt = m.occurred_at;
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

  const filtered = conversations.filter((c) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return c.name.toLowerCase().includes(q) || (c.phone || "").includes(q);
  });

  const active = conversations.find((c) => c.jid === activeJid) || null;

  const sendReply = useMutation({
    mutationFn: (jid: string) => messagingApi.waReply(jid, reply.trim()),
    onSuccess: () => {
      setReply("");
      qc.invalidateQueries({ queryKey: ["wa-inbox"] });
    },
    onError: (e: any) => toast.error(e.message || "Could not send reply"),
  });

  return (
    <div className="sw-card overflow-hidden p-0">
      <div className="flex items-center gap-2.5 border-b border-white/10 p-4">
        <span className="sw-icon-chip size-9">
          <MessageCircle size={16} />
        </span>
        <div>
          <h3 className="text-[0.95rem] font-semibold">WhatsApp conversations</h3>
          <p className="text-[12px] text-[color:var(--sw-muted)]">Every inbound and outbound message on the connected number, replied to from here.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr]">
        <div className="border-b border-white/10 lg:border-b-0 lg:border-r">
          <div className="p-3">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[color:var(--sw-muted)]" />
              <input className="sw-input pl-7! text-[12.5px]" placeholder="Search conversations" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="max-h-[520px] overflow-y-auto">
            {isLoading && <div className="flex justify-center py-8"><Spinner size="sm" /></div>}
            {!isLoading && !filtered.length && (
              <p className="px-4 py-6 text-center text-[12.5px] text-[color:var(--sw-muted)]">
                Nothing yet. Connect WhatsApp above to start receiving messages here.
              </p>
            )}
            {filtered.map((c) => {
              const sorted = [...c.messages].sort((a, b) => (a.occurred_at || "").localeCompare(b.occurred_at || ""));
              const last = sorted[sorted.length - 1];
              const isActive = activeJid === c.jid;
              return (
                <button
                  key={c.jid}
                  onClick={() => setActiveJid(c.jid)}
                  className={`flex w-full items-start gap-2.5 border-b border-white/5 px-4 py-3 text-left transition-colors ${
                    isActive ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                  }`}
                >
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold uppercase" style={{ background: "#25D36633" }}>
                    {c.name.slice(0, 2)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] font-medium">{c.name}</span>
                      <span className="shrink-0 text-[10.5px] text-[color:var(--sw-muted)]">{timeAgo(c.lastAt)}</span>
                    </div>
                    <p className="truncate text-[12px] text-white/80">
                      {last?.direction === "out" ? "You: " : ""}{last?.body}
                    </p>
                  </div>
                  <span className="mt-0.5 shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-[color:var(--sw-muted)]">{sorted.length}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-[420px] flex-col">
          {!active ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-white/5">
                <MessageCircle size={18} className="text-[color:var(--sw-muted)]" />
              </span>
              <p className="text-[13px] font-medium">Pick a conversation</p>
              <p className="text-[12px] text-[color:var(--sw-muted)]">Comments, mentions and DMs from every connected account land here.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
                <span className="flex size-8 items-center justify-center rounded-full text-[11px] font-semibold uppercase" style={{ background: "#25D36633" }}>
                  {active.name.slice(0, 2)}
                </span>
                <div>
                  <div className="text-[13px] font-medium">{active.name}</div>
                  {active.phone && <div className="text-[11px] text-[color:var(--sw-muted)]">{active.phone}</div>}
                </div>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-4">
                {[...active.messages].sort((a, b) => (a.occurred_at || "").localeCompare(b.occurred_at || "")).map((m) => (
                  <div key={m.id} className={`flex ${m.direction === "out" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-[13px] ${
                        m.direction === "out" ? "bg-[color:var(--sw-red)]/20 text-white" : "bg-white/[0.06] text-white/90"
                      }`}
                    >
                      {m.body}
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-white/10 p-3">
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reply.trim()) return;
                    sendReply.mutate(active.jid);
                  }}
                >
                  <input className="sw-input flex-1" placeholder="Type a reply..." value={reply} onChange={(e) => setReply(e.target.value)} />
                  <button type="submit" className="sw-btn-primary px-3" disabled={sendReply.isPending || !reply.trim()}>
                    <Send size={14} />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
