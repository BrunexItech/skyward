"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, RefreshCw, Send, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";

export function InboxPanel() {
  const qc = useQueryClient();
  const { data: messages, isLoading } = useQuery({ queryKey: ["social-inbox"], queryFn: () => socialApi.listInbox(30) });
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState("");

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
      setOpenId(null);
      qc.invalidateQueries({ queryKey: ["social-inbox"] });
      toast.success("Reply sent");
    },
    onError: (err: any) => toast.error(err.message || "Could not send reply"),
  });

  return (
    <div className="sw-card sw-card-interactive p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="sw-icon-chip size-9">
            <Inbox size={16} />
          </span>
          <h3 className="text-[0.95rem] font-semibold">Comments and DMs</h3>
        </div>
        <button className="sw-btn-secondary flex items-center gap-1.5 px-3! py-1.5!" onClick={() => sync.mutate()} disabled={sync.isPending}>
          <RefreshCw size={13} className={sync.isPending ? "animate-spin" : ""} /> Sync now
        </button>
      </div>
      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
        Messages that look like a booking inquiry are sent straight to the CRM's Social Leads tab. Open a message to reply from here.
      </p>

      <div className="mt-4 divide-y divide-white/10">
        {isLoading && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Loading...</p>}
        {!isLoading && !messages?.length && (
          <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">
            Nothing synced yet. Connect an Instagram account above, then click Sync now.
          </p>
        )}
        {messages?.map((m: any) => {
          const isOpen = openId === m.id;
          const canReply = m.kind === "dm" ? !!m.recipient_id : !!m.profile_username;
          return (
            <div key={m.id} className="py-3">
              <button className="flex w-full items-start gap-3 text-left" onClick={() => setOpenId(isOpen ? null : m.id)}>
                {m.is_lead && <Sparkles size={15} className="mt-0.5 shrink-0 text-[color:var(--sw-red)]" />}
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-medium">{m.author_name || "Unknown"}</div>
                  <div className="truncate text-[13px] text-white/80">{m.message}</div>
                  <div className="mt-0.5 text-[12px] text-[color:var(--sw-muted)]">
                    {m.platform} · {m.is_lead ? "Flagged as a lead" : "No buying signal detected"}
                    {m.replied ? " · Replied" : ""}
                  </div>
                </div>
              </button>
              {isOpen && (
                <div className="mt-3 ml-7 space-y-2 border-l border-white/10 pl-4">
                  {m.replied && m.replied_message && (
                    <div className="rounded-lg bg-white/10 px-3 py-1.5 text-[13px] text-white/80">
                      You replied: {m.replied_message}
                    </div>
                  )}
                  {canReply ? (
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!reply.trim()) return;
                        sendReply.mutate(m.id);
                      }}
                    >
                      <input
                        className="sw-input flex-1"
                        placeholder={m.kind === "dm" ? "Type a reply..." : "Type a comment reply..."}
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
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
