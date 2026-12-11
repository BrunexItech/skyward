"use client";

import { useQuery } from "@tanstack/react-query";
import { socialApi } from "@/lib/api";

const COLORS: Record<string, string> = {
  facebook: "#1877F2", instagram: "#dd2a7b", x: "#64748b",
  tiktok: "#f8fafc", linkedin: "#0A66C2", youtube: "#FF0000",
};

export function SocialReachChart() {
  const { data: connections, isLoading } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections });

  const connected = (connections || []).filter((c: any) => c.status === "connected" && (c.followers || 0) > 0);
  const total = connected.reduce((n: number, c: any) => n + (c.followers || 0), 0);

  let acc = 0;
  const stops = connected.map((c: any) => {
    const start = (acc / total) * 100;
    acc += c.followers;
    const end = (acc / total) * 100;
    return `${COLORS[c.platform] || "#64748b"} ${start}% ${end}%`;
  });

  return (
    <div className="flex h-full flex-col rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <h3 className="text-[13px] font-semibold">Social Reach by Platform</h3>
      <p className="mt-0.5 text-[11.5px] text-[color:var(--sw-muted)]">Audience across connected accounts.</p>

      <div className="mt-4 flex flex-1 items-center justify-center gap-5">
        {isLoading ? (
          <span className="size-28 animate-pulse rounded-full bg-white/10" />
        ) : total === 0 ? (
          <p className="py-6 text-center text-[12.5px] text-[color:var(--sw-muted)]">
            No connected accounts with followers yet.
          </p>
        ) : (
          <>
            <div
              className="relative size-28 shrink-0 rounded-full"
              style={{ background: `conic-gradient(${stops.join(", ")})` }}
            >
              <div className="absolute inset-[18%] flex flex-col items-center justify-center rounded-full bg-[color:var(--sw-navy)]">
                <span className="text-[14px] font-bold">{total.toLocaleString()}</span>
                <span className="text-[9px] text-[color:var(--sw-muted)]">followers</span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              {connected.map((c: any) => (
                <div key={c.id} className="flex items-center gap-1.5 text-[11.5px]">
                  <span className="size-2 rounded-full" style={{ background: COLORS[c.platform] || "#64748b" }} />
                  <span className="capitalize text-[color:var(--sw-muted)]">{c.platform}</span>
                  <span className="font-semibold">{(c.followers || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
