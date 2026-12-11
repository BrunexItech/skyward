"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { format } from "date-fns";
import { CalendarClock } from "lucide-react";
import { socialApi } from "@/lib/api";

export function UpcomingPosts() {
  const { data: posts, isLoading } = useQuery({ queryKey: ["social-posts"], queryFn: socialApi.listPosts });

  const upcoming = (posts || [])
    .filter((p: any) => p.status === "scheduled" && p.scheduled_at)
    .sort((a: any, b: any) => a.scheduled_at.localeCompare(b.scheduled_at))
    .slice(0, 5);

  return (
    <div className="h-full rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold">Upcoming Posts</h3>
        <Link href="/dashboard/social/calendar" className="text-[11px] font-medium text-[color:var(--sw-red)] hover:underline">
          Calendar →
        </Link>
      </div>

      <div className="mt-3 divide-y divide-white/[0.06]">
        {isLoading && <p className="py-6 text-center text-[12.5px] text-[color:var(--sw-muted)]">Loading…</p>}
        {!isLoading && upcoming.length === 0 && (
          <div className="py-6 text-center">
            <p className="text-[12.5px] text-[color:var(--sw-muted)]">Nothing scheduled.</p>
            <Link href="/dashboard/social/calendar" className="mt-1 inline-block text-[11.5px] font-medium text-[color:var(--sw-red)] hover:underline">
              Schedule a post
            </Link>
          </div>
        )}
        {upcoming.map((p: any) => (
          <div key={p.id} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/[0.06]">
              <CalendarClock size={11.5} className="text-[color:var(--sw-muted)]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium">{p.caption || "(no caption)"}</p>
              <p className="truncate text-[11px] capitalize text-[color:var(--sw-muted)]">{p.platforms.join(", ")}</p>
            </div>
            <span className="shrink-0 text-[10.5px] text-[color:var(--sw-muted)]">
              {format(new Date(p.scheduled_at), "d MMM, HH:mm")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
