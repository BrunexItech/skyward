"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Facebook, Instagram, Linkedin, MessageCircle, RefreshCw, Search, Send, Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";

const PLATFORM_META: Record<string, { label: string; icon: any; bg: string }> = {
  facebook: { label: "Facebook", icon: Facebook, bg: "#1877F2" },
  instagram: { label: "Instagram", icon: Instagram, bg: "linear-gradient(135deg,#f58529,#dd2a7b,#8134af)" },
  linkedin: { label: "LinkedIn", icon: Linkedin, bg: "#0A66C2" },
  whatsapp: { label: "WhatsApp", icon: MessageCircle, bg: "#25D366" },
};

type Tab = "open" | "done" | "comments" | "mentions" | "dms";

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / 86400000);
  if (days >= 1) return `${days}d ago`;
  const hours = Math.floor(diffMs / 3600000);
  if (hours >= 1) return `${hours}h ago`;
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  return `${mins}m ago`;
}

export function InboxPanel() {
  const qc = useQueryClient();
  const { data: messages, isLoading } = useQuery({ queryKey: ["social-inbox"], queryFn: () => socialApi.listInbox(100) });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<Tab>("open");
  const [platformFilter, setPlatformFilter] = useState<string | null>(null);

  const sync = useMutation({
    mutationFn: () => socialApi.triggerInboxSync(),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["social-inbox"] });
      qc.invalidateQueries({ queryKey: ["social-leads-summary"] });
      if (result.errors?.length) {
        toast.error(`Synced with issues: ${result.errors[0]}`);
      } else {
        toast.success(`${result.new_messages} new message(s), ${result.new_leads} turned into leads`);
      }
    },
    onError: (err: any) => toast.error(err.message || "Sync failed"),
  });

  const sendReply = useMutation({
    mutationFn: (messageId: string) => socialApi.replyToInbox(messageId, reply.trim()),
    onSuccess: () => {
      setReply("");
      qc.invalidateQueries({ queryKey: ["social-inbox"] });
      toast.success("Reply sent");
    },
    onError: (err: any) => toast.error(err.message || "Could not send reply"),
  });

  const all = messages || [];
  const unreadCount = all.filter((m: any) => !m.replied).length;
  const openCount = all.filter((m: any) => !m.replied).length;
  const leadCount = all.filter((m: any) => m.is_lead).length;
  const resolvedCount = all.filter((m: any) => m.replied).length;
  const platformsPresent = Array.from(new Set(all.map((m: any) => m.platform)));

  const filtered = useMemo(() => {
    return all
      .filter((m: any) => {
        if (tab === "open" && m.replied) return false;
        if (tab === "done" && !m.replied) return false;
        if (tab === "comments" && m.kind !== "comment") return false;
        if (tab === "mentions" && m.kind !== "mention") return false;
        if (tab === "dms" && m.kind !== "dm") return false;
        if (platformFilter && m.platform !== platformFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          if (!(m.author_name || "").toLowerCase().includes(q) && !(m.message || "").toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a: any, b: any) => (b.created_at || "").localeCompare(a.created_at || ""));
  }, [all, tab, platformFilter, search]);

  const active = all.find((m: any) => m.id === activeId) || null;
  const canReply = active ? (active.kind === "dm" ? !!active.recipient_id : !!active.profile_username) : false;

  return (
    <div className="flex flex-col gap-4">
      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Unread", value: unreadCount, color: "#60a5fa" },
          { label: "Open", value: openCount, color: "#38bdf8" },
          { label: "Flagged leads", value: leadCount, color: "var(--sw-red)" },
          { label: "Resolved", value: resolvedCount, color: "#34d399" },
        ].map((t) => (
          <div key={t.label} className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <span className="absolute -right-3 -top-3 size-14 rounded-full opacity-[0.14] blur-2xl" style={{ background: t.color }} />
            <div className="text-[10.5px] font-medium uppercase tracking-wide text-[color:var(--sw-muted)]">{t.label}</div>
            <div className="mt-1 text-[19px] font-bold" style={{ color: t.color }}>{t.value}</div>
          </div>
        ))}
      </div>

      <div className="sw-card p-0 overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 p-4">
          <div className="flex items-center gap-2.5">
            <span className="sw-icon-chip size-9">
              <MessageCircle size={16} />
            </span>
            <div>
              <h3 className="text-[0.95rem] font-semibold">Social Media Inbox</h3>
              <p className="text-[12px] text-[color:var(--sw-muted)]">Every comment, mention and DM from your connected accounts, in one queue</p>
            </div>
          </div>
          <button className="sw-btn-secondary flex items-center gap-1.5 px-3! py-1.5!" onClick={() => sync.mutate()} disabled={sync.isPending}>
            <RefreshCw size={13} className={sync.isPending ? "animate-spin" : ""} /> Sync now
          </button>
        </div>

        {/* Platform pills */}
        {platformsPresent.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-b border-white/10 px-4 py-2.5">
            <button
              onClick={() => setPlatformFilter(null)}
              className={`rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                !platformFilter ? "border-[color:var(--sw-red)]/40 bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "border-white/10 text-[color:var(--sw-muted)]"
              }`}
            >
              All
            </button>
            {platformsPresent.map((p: any) => {
              const meta = PLATFORM_META[p];
              return (
                <button
                  key={p}
                  onClick={() => setPlatformFilter(p === platformFilter ? null : p)}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium capitalize transition-colors ${
                    platformFilter === p ? "border-[color:var(--sw-red)]/40 bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "border-white/10 text-[color:var(--sw-muted)]"
                  }`}
                >
                  <span className="flex size-3.5 items-center justify-center rounded-full" style={{ background: meta?.bg || "var(--sw-muted)" }} />
                  {meta?.label || p}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr]">
          {/* Conversation list */}
          <div className="border-b border-white/10 lg:border-b-0 lg:border-r">
            <div className="p-3">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[color:var(--sw-muted)]" />
                <input
                  className="sw-input pl-7! text-[12.5px]"
                  placeholder="Search conversations"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {([
                  ["open", "Open"], ["done", "Done"], ["comments", "Comments"], ["mentions", "Mentions"], ["dms", "DMs"],
                ] as [Tab, string][]).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      tab === key ? "bg-white/10 text-[color:var(--sw-text)]" : "text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="max-h-[520px] overflow-y-auto">
              {isLoading && <div className="flex justify-center py-8"><Spinner size="sm" /></div>}
              {!isLoading && !filtered.length && (
                <p className="px-4 py-6 text-center text-[12.5px] text-[color:var(--sw-muted)]">
                  Nothing here. Connect an account and click Sync now.
                </p>
              )}
              {filtered.map((m: any) => {
                const meta = PLATFORM_META[m.platform];
                const isActive = activeId === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setActiveId(m.id)}
                    className={`flex w-full items-start gap-2.5 border-b border-white/5 px-4 py-3 text-left transition-colors ${
                      isActive ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <span className="relative mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold uppercase">
                      {(m.author_name || "?").slice(0, 2)}
                      <span className="absolute -right-0.5 -bottom-0.5 flex size-3.5 items-center justify-center rounded-full border-2 border-[color:var(--sw-navy)]" style={{ background: meta?.bg || "var(--sw-muted)" }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-medium">{m.author_name || "Someone"}</span>
                        <span className="shrink-0 text-[10.5px] text-[color:var(--sw-muted)]">{timeAgo(m.created_at)}</span>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] text-[color:var(--sw-muted)]">
                        {m.kind === "dm" ? "DM" : m.kind === "mention" ? "Mentioned you" : "Commented"}
                      </p>
                      <p className="truncate text-[12.5px] text-white/85">{m.message}</p>
                    </div>
                    {m.is_lead && <Sparkles size={13} className="mt-1 shrink-0 text-[color:var(--sw-red)]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail panel */}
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
                <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold uppercase">
                      {(active.author_name || "?").slice(0, 2)}
                    </span>
                    <div>
                      <div className="text-[13px] font-medium">{active.author_name || "Someone"}</div>
                      <div className="text-[11px] capitalize text-[color:var(--sw-muted)]">
                        {PLATFORM_META[active.platform]?.label || active.platform} · {active.is_lead ? "Flagged as a lead" : "No buying signal detected"}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  <div className="max-w-[80%] rounded-xl bg-white/[0.06] px-3.5 py-2.5 text-[13px] text-white/90">
                    {active.message}
                  </div>
                  {active.replied && active.replied_message && (
                    <div className="ml-auto max-w-[80%] rounded-xl bg-[color:var(--sw-red)]/15 px-3.5 py-2.5 text-[13px] text-white/90">
                      {active.replied_message}
                    </div>
                  )}
                </div>
                <div className="border-t border-white/10 p-3">
                  {canReply ? (
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!reply.trim()) return;
                        sendReply.mutate(active.id);
                      }}
                    >
                      <input
                        className="sw-input flex-1"
                        placeholder={active.kind === "dm" ? "Type a reply..." : "Type a comment reply..."}
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                      />
                      <button type="submit" className="sw-btn-primary px-3" disabled={sendReply.isPending || !reply.trim()}>
                        <Send size={14} />
                      </button>
                    </form>
                  ) : (
                    <p className="text-[12px] text-[color:var(--sw-muted)]">
                      Can't reply to this one yet — missing the thread details from Upload Post.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
