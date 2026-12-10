"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, RefreshCw, Share2, Unlink } from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";

const PLATFORMS = ["instagram", "facebook", "x", "tiktok", "linkedin", "youtube"];

export function ConnectionsPanel() {
  const qc = useQueryClient();
  const [profileUsername, setProfileUsername] = useState("skyward-airlines");
  const [platforms, setPlatforms] = useState<string[]>(["instagram", "facebook"]);

  const { data: connections, isLoading } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections });
  const { data: config } = useQuery({ queryKey: ["social-config"], queryFn: socialApi.config });

  const connect = useMutation({
    mutationFn: () => socialApi.startConnect({ profile_username: profileUsername, platforms }),
    onSuccess: (data) => {
      window.open(data.access_url, "_blank", "noopener,noreferrer");
      toast.success("Opened the Upload Post connect page in a new tab");
    },
    onError: (err: any) => toast.error(err.message || "Could not start connect flow"),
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

  const togglePlatform = (p: string) =>
    setPlatforms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));

  return (
    <div className="sw-card sw-card-interactive p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="sw-icon-chip size-9">
            <Share2 size={16} />
          </span>
          <h3 className="text-[0.95rem] font-semibold">Connected accounts</h3>
        </div>
        {config && !config.upload_post_configured && (
          <span className="sw-badge border-[color:var(--sw-red)]/30! text-[color:var(--sw-red)]!">Upload Post key not set</span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <div>
          <label className="sw-label">Upload Post profile</label>
          <input
            className="sw-input w-56"
            value={profileUsername}
            onChange={(e) => setProfileUsername(e.target.value)}
            placeholder="skyward-airlines"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PLATFORMS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => togglePlatform(p)}
              className={`rounded-lg border px-2.5 py-1.5 text-[12px] font-medium capitalize transition-colors ${
                platforms.includes(p)
                  ? "border-[color:var(--sw-red)]/40 bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]"
                  : "border-white/10 text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <button className="sw-btn-primary flex items-center gap-1.5" onClick={() => connect.mutate()} disabled={connect.isPending}>
          <Link2 size={14} /> Connect
        </button>
        <button className="sw-btn-secondary flex items-center gap-1.5" onClick={() => sync.mutate()} disabled={sync.isPending}>
          <RefreshCw size={14} className={sync.isPending ? "animate-spin" : ""} /> Sync status
        </button>
      </div>

      <div className="mt-4 divide-y divide-white/10 border-t border-white/10">
        {isLoading && <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">Loading...</p>}
        {!isLoading && !connections?.length && (
          <p className="py-4 text-[13px] text-[color:var(--sw-muted)]">
            No accounts connected yet. Connect a profile above, finish the Upload Post flow in the new tab, then click Sync status.
          </p>
        )}
        {connections?.map((c: any) => (
          <div key={c.id} className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <span className="sw-icon-chip size-8">
                <Share2 size={14} />
              </span>
              <div>
                <div className="text-[13.5px] font-medium capitalize">
                  {c.platform} {c.handle ? `· ${c.handle}` : ""}
                </div>
                <div className="text-[12px] text-[color:var(--sw-muted)]">
                  {c.status === "connected" ? "Connected" : "Disconnected"}
                  {typeof c.followers === "number" ? ` · ${c.followers.toLocaleString()} followers` : ""}
                </div>
              </div>
            </div>
            <button
              className="flex items-center gap-1 text-[12px] text-[color:var(--sw-muted)] hover:text-[color:var(--sw-red)]"
              onClick={() => disconnect.mutate(c.id)}
            >
              <Unlink size={13} /> Disconnect
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
