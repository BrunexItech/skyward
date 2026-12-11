"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import {
  CheckCircle2, Facebook, Instagram, Link2, Linkedin, Music2, RefreshCw, Share2, Unlink, Users, Youtube, Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";
import { SpinnerBlock } from "@/components/ui/Spinner";

const PLATFORM_META: Record<string, { label: string; icon: any; bg: string; fg: string }> = {
  facebook: { label: "Facebook", icon: Facebook, bg: "#1877F2", fg: "#fff" },
  instagram: { label: "Instagram", icon: Instagram, bg: "linear-gradient(135deg,#f58529,#dd2a7b,#8134af)", fg: "#fff" },
  x: { label: "X", icon: null, bg: "#000000", fg: "#fff" },
  tiktok: { label: "TikTok", icon: Music2, bg: "#000000", fg: "#fff" },
  linkedin: { label: "LinkedIn", icon: Linkedin, bg: "#0A66C2", fg: "#fff" },
  youtube: { label: "YouTube", icon: Youtube, bg: "#FF0000", fg: "#fff" },
};
const PLATFORM_ORDER = ["facebook", "instagram", "x", "tiktok", "linkedin", "youtube"];

function PlatformIcon({ platform, size = 20 }: { platform: string; size?: number }) {
  const meta = PLATFORM_META[platform];
  if (!meta) return <Share2 size={size} />;
  if (meta.icon) {
    const Icon = meta.icon;
    return <Icon size={size} color={meta.fg} />;
  }
  return <span style={{ fontSize: size * 0.8, fontWeight: 800, color: meta.fg, lineHeight: 1 }}>X</span>;
}

export function ConnectionsPanel() {
  const qc = useQueryClient();
  const [profileUsername, setProfileUsername] = useState("skyward-airlines");
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);

  const { data: connections, isLoading } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections });
  const { data: config } = useQuery({ queryKey: ["social-config"], queryFn: socialApi.config });

  const connect = useMutation({
    mutationFn: (platform: string) =>
      socialApi.startConnect({ profile_username: profileUsername, platforms: [platform], redirect_path: "/dashboard/social/connections?connected=1" }),
    onSuccess: (data) => {
      window.open(data.access_url, "_blank", "noopener,noreferrer");
      toast.success("Opened the connect page in a new tab — click Sync status once you're done");
    },
    onError: (err: any) => toast.error(err.message || "Could not start connect flow"),
    onSettled: () => setConnectingPlatform(null),
  });

  const sync = useMutation({
    mutationFn: () => socialApi.syncConnections(profileUsername),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["social-connections"] });
      toast.success("Connections refreshed");
    },
    onError: (err: any) => toast.error(err.message || "Sync failed"),
  });

  const disconnect = useMutation({
    mutationFn: (id: string) => socialApi.disconnect(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["social-connections"] }),
  });

  // Opening this panel is almost always right after connecting an account on
  // Upload Post's site, so refresh from source once instead of making staff
  // remember to click "Sync status" themselves.
  const didAutoSync = useRef(false);
  useEffect(() => {
    if (didAutoSync.current) return;
    didAutoSync.current = true;
    sync.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startConnect = (platform: string) => {
    setConnectingPlatform(platform);
    connect.mutate(platform);
  };

  const connectedByPlatform = useMemo(() => {
    const map = new Map<string, any>();
    for (const c of connections || []) {
      if (c.status === "connected") map.set(c.platform, c);
    }
    return map;
  }, [connections]);

  const notConnected = PLATFORM_ORDER.filter((p) => !connectedByPlatform.has(p));
  const totalAudience = Array.from(connectedByPlatform.values()).reduce((sum, c) => sum + (c.followers || 0), 0);

  return (
    <div className="sw-card sw-card-interactive p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="sw-icon-chip size-9">
            <Share2 size={16} />
          </span>
          <div>
            <h3 className="text-[0.95rem] font-semibold">Connected accounts</h3>
            <p className="text-[12px] text-[color:var(--sw-muted)]">Link Skyward's social profiles so posts and leads flow in automatically</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {config && !config.upload_post_configured && (
            <span className="sw-badge border-[color:var(--sw-red)]/30! text-[color:var(--sw-red)]!">Upload Post key not set</span>
          )}
          <button className="sw-btn-secondary flex items-center gap-1.5" onClick={() => sync.mutate()} disabled={sync.isPending}>
            <RefreshCw size={14} className={sync.isPending ? "animate-spin" : ""} /> Sync status
          </button>
        </div>
      </div>

      <div className="mt-4">
        <label className="sw-label">Upload Post profile</label>
        <input
          className="sw-input w-56"
          value={profileUsername}
          onChange={(e) => setProfileUsername(e.target.value)}
          placeholder="skyward-airlines"
        />
      </div>

      {isLoading ? (
        <SpinnerBlock label="Loading connections…" minHeight={140} />
      ) : (
        <>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sw-kpi-card min-w-0">
              <div className="relative z-10 flex items-start justify-between">
                <span className="text-[12.5px] font-medium text-[color:var(--sw-muted)]">Connected</span>
                <span className="sw-icon-chip size-9"><CheckCircle2 size={16} /></span>
              </div>
              <div className="relative z-10 mt-4 font-[family-name:var(--font-display)] text-[1.7rem] font-bold">
                {connectedByPlatform.size}/{PLATFORM_ORDER.length}
              </div>
            </div>
            <div className="sw-kpi-card min-w-0">
              <div className="relative z-10 flex items-start justify-between">
                <span className="text-[12.5px] font-medium text-[color:var(--sw-muted)]">Total audience</span>
                <span className="sw-icon-chip size-9"><Users size={16} /></span>
              </div>
              <div className="relative z-10 mt-4 font-[family-name:var(--font-display)] text-[1.7rem] font-bold">
                {totalAudience.toLocaleString()}
              </div>
            </div>
            <div className="sw-kpi-card min-w-0">
              <div className="relative z-10 flex items-start justify-between">
                <span className="text-[12.5px] font-medium text-[color:var(--sw-muted)]">Publish-ready</span>
                <span className="sw-icon-chip size-9"><Zap size={16} /></span>
              </div>
              <div
                className="relative z-10 mt-4 font-[family-name:var(--font-display)] text-[1.7rem] font-bold"
                style={{ color: connectedByPlatform.size > 0 ? "#4ade80" : "var(--sw-muted)" }}
              >
                {connectedByPlatform.size > 0 ? "Yes" : "No"}
              </div>
            </div>
          </div>

          {connectedByPlatform.size > 0 && (
            <>
              <p className="mt-5 text-[11px] font-medium uppercase tracking-wide text-[color:var(--sw-muted)]">
                Connected ({connectedByPlatform.size})
              </p>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from(connectedByPlatform.values()).map((c: any) => {
                  const meta = PLATFORM_META[c.platform];
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border p-4"
                      style={{ borderColor: "rgba(74,222,128,0.35)", background: "rgba(74,222,128,0.04)" }}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                          style={{ background: meta?.bg || "var(--sw-red)" }}
                        >
                          <PlatformIcon platform={c.platform} size={17} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13.5px] font-semibold">{meta?.label || c.platform}</span>
                            <span className="flex items-center gap-1 rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                              <CheckCircle2 size={10} /> Connected
                            </span>
                          </div>
                          <div className="truncate text-[11.5px] text-[color:var(--sw-muted)]">{c.handle ? `@${c.handle}` : c.display_name || ""}</div>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-lg bg-black/20 px-2.5 py-2 text-center">
                          <div className="text-[13px] font-bold text-[color:var(--sw-red)]">{(c.followers ?? 0).toLocaleString()}</div>
                          <div className="text-[10px] text-[color:var(--sw-muted)]">followers</div>
                        </div>
                        <div className="rounded-lg bg-black/20 px-2.5 py-2 text-center">
                          <div className="text-[13px] font-bold">
                            {c.last_synced_at ? formatDistanceToNowStrict(new Date(c.last_synced_at), { addSuffix: false }) : "—"}
                          </div>
                          <div className="text-[10px] text-[color:var(--sw-muted)]">synced ago</div>
                        </div>
                      </div>

                      <button
                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2 text-[12px] font-medium text-[color:var(--sw-muted)] transition-colors hover:border-[color:var(--sw-red)]/40 hover:text-[color:var(--sw-red)]"
                        onClick={() => disconnect.mutate(c.id)}
                      >
                        <Unlink size={13} /> Disconnect
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {notConnected.length > 0 && (
            <>
              <p className="mt-5 text-[11px] font-medium uppercase tracking-wide text-[color:var(--sw-muted)]">
                Not connected ({notConnected.length})
              </p>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {notConnected.map((platform) => {
                  const meta = PLATFORM_META[platform];
                  const pending = connect.isPending && connectingPlatform === platform;
                  return (
                    <div key={platform} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg opacity-70"
                          style={{ background: meta?.bg || "var(--sw-muted)" }}
                        >
                          <PlatformIcon platform={platform} size={17} />
                        </span>
                        <div className="min-w-0">
                          <span className="truncate text-[13.5px] font-semibold">{meta?.label || platform}</span>
                          <div className="text-[11.5px] text-[color:var(--sw-muted)]">Not connected</div>
                        </div>
                      </div>
                      <button
                        className="sw-btn-primary mt-3.5 flex w-full items-center justify-center gap-1.5"
                        onClick={() => startConnect(platform)}
                        disabled={pending}
                      >
                        <Link2 size={14} /> {pending ? "Opening…" : "Connect"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
