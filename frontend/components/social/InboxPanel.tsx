"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, RefreshCw, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";

export function InboxPanel() {
  const qc = useQueryClient();
  const { data: messages, isLoading } = useQuery({ queryKey: ["social-inbox"], queryFn: () => socialApi.listInbox(30) });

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
        Messages that look like a booking inquiry are sent straight to the CRM's Social Leads tab.
      </p>

      <div className="mt-4 divide-y divide-white/10">
        {isLoading && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Loading...</p>}
        {!isLoading && !messages?.length && (
          <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">
            Nothing synced yet. Connect an Instagram account above, then click Sync now.
          </p>
        )}
        {messages?.map((m: any) => (
          <div key={m.id} className="flex items-start gap-3 py-3">
            {m.is_lead && <Sparkles size={15} className="mt-0.5 shrink-0 text-[color:var(--sw-red)]" />}
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-medium">{m.author_name || "Unknown"}</div>
              <div className="truncate text-[13px] text-white/80">{m.message}</div>
              <div className="mt-0.5 text-[12px] text-[color:var(--sw-muted)]">
                {m.platform} · {m.is_lead ? "Flagged as a lead" : "No buying signal detected"}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
