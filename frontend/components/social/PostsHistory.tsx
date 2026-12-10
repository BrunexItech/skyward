"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, History, XCircle } from "lucide-react";
import { socialApi } from "@/lib/api";

const STATUS_STYLE: Record<string, { icon: any; className: string }> = {
  published: { icon: CheckCircle2, className: "text-emerald-400" },
  scheduled: { icon: Clock, className: "text-[color:var(--sw-muted)]" },
  publishing: { icon: Clock, className: "text-[color:var(--sw-muted)]" },
  failed: { icon: XCircle, className: "text-[color:var(--sw-red)]" },
  partial: { icon: XCircle, className: "text-amber-400" },
};

export function PostsHistory() {
  const { data: posts, isLoading } = useQuery({ queryKey: ["social-posts"], queryFn: socialApi.listPosts });

  return (
    <div className="sw-card sw-card-interactive p-5">
      <div className="flex items-center gap-2.5">
        <span className="sw-icon-chip size-9">
          <History size={16} />
        </span>
        <h3 className="text-[0.95rem] font-semibold">Recent posts</h3>
      </div>
      <div className="mt-3 divide-y divide-white/10">
        {isLoading && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Loading...</p>}
        {!isLoading && !posts?.length && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">No posts yet.</p>}
        {posts?.map((p: any) => {
          const style = STATUS_STYLE[p.status] || STATUS_STYLE.scheduled;
          const Icon = style.icon;
          return (
            <div key={p.id} className="flex items-start gap-3 py-3">
              <Icon size={16} className={`mt-0.5 shrink-0 ${style.className}`} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px]">{p.caption || "(no caption)"}</div>
                <div className="mt-0.5 text-[12px] text-[color:var(--sw-muted)]">
                  {p.platforms.join(", ")} · {p.status}
                  {p.error ? ` · ${p.error}` : ""}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
