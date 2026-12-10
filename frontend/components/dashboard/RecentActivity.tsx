"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Phone, Mail, MessageCircle, MessagesSquare, Users2, StickyNote } from "lucide-react";
import { crmApi } from "@/lib/api";

const KIND_ICON: Record<string, any> = {
  call: Phone, email: Mail, whatsapp: MessageCircle, sms: MessagesSquare,
  meeting: Users2, social_reply: MessageCircle, note: StickyNote,
};

export function RecentActivity() {
  const { data } = useQuery({ queryKey: ["recent-activity"], queryFn: () => crmApi.recentActivity(12) });

  return (
    <div className="sw-card p-6">
      <h3 className="text-[0.95rem] font-semibold">Recent Activity</h3>
      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
        Every logged touchpoint across the team: the trail that proves a lead was actually followed up on.
      </p>

      <div className="mt-5 divide-y divide-white/[0.06]">
        {(data || []).map((item: any) => {
          const Icon = KIND_ICON[item.kind] || StickyNote;
          return (
            <Link
              key={item.id}
              href={`/dashboard/crm?passenger=${item.passenger_id}`}
              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0 hover:opacity-80"
            >
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06]">
                <Icon size={13} className="text-[color:var(--sw-muted)]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px]">
                  <span className="font-semibold">{item.passenger_name}</span>{" "}
                  <span className="text-[color:var(--sw-muted)]">
                    {item.kind.replace("_", " ")}{item.direction ? ` (${item.direction})` : ""}
                  </span>
                </p>
                {item.note && <p className="truncate text-[12px] text-[color:var(--sw-muted)]">{item.note}</p>}
              </div>
              <span className="shrink-0 text-[11px] text-[color:var(--sw-muted)]">
                {formatDistanceToNow(new Date(item.occurred_at), { addSuffix: true })}
              </span>
            </Link>
          );
        })}
        {!data?.length && (
          <p className="py-6 text-center text-[13px] text-[color:var(--sw-muted)]">
            Nothing logged yet. Touchpoints you record in the CRM will show up here.
          </p>
        )}
      </div>
    </div>
  );
}
