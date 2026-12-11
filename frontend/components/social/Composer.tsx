"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Facebook, Instagram, Linkedin, Music2, Youtube, Hash, Link2, Upload,
  Clock, Send, X, CheckCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";

type MediaItem = { url: string; kind: "image" | "video" };

const PLATFORM_META: Record<string, { label: string; icon: any; bg: string }> = {
  facebook: { label: "Facebook", icon: Facebook, bg: "#1877F2" },
  instagram: { label: "Instagram", icon: Instagram, bg: "linear-gradient(135deg,#f58529,#dd2a7b,#8134af)" },
  x: { label: "X", icon: null, bg: "#000000" },
  tiktok: { label: "TikTok", icon: Music2, bg: "#000000" },
  linkedin: { label: "LinkedIn", icon: Linkedin, bg: "#0A66C2" },
  youtube: { label: "YouTube", icon: Youtube, bg: "#FF0000" },
};

function PlatformIcon({ platform, size = 15 }: { platform: string; size?: number }) {
  const meta = PLATFORM_META[platform];
  if (!meta?.icon) return <span style={{ fontSize: size * 0.75, fontWeight: 800, lineHeight: 1 }}>X</span>;
  const Icon = meta.icon;
  return <Icon size={size} color="#fff" />;
}

export function Composer() {
  const qc = useQueryClient();
  const { data: connections } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections });
  const { data: campaigns } = useQuery({ queryKey: ["social-campaigns"], queryFn: socialApi.listCampaigns });
  const connectedAccounts = (connections || []).filter((c: any) => c.status === "connected");
  const connectedPlatforms = Array.from(new Set(connectedAccounts.map((c: any) => c.platform)));

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileUsername, setProfileUsername] = useState("skyward-airlines");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [hashtag, setHashtag] = useState("");
  const [link, setLink] = useState("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isStory, setIsStory] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");
  const [campaignId, setCampaignId] = useState("");

  const hasVideo = media.some((m) => m.kind === "video");
  const hasPhotos = media.some((m) => m.kind === "image");
  const instagramOnly = platforms.length === 1 && platforms[0] === "instagram";
  const canBeStory = instagramOnly && media.length > 0;

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const picked = Array.from(files);
    const firstKind = picked[0].type.startsWith("video/") ? "video" : picked[0].type.startsWith("image/") ? "image" : null;
    if (!firstKind) {
      toast.error("Only image or video files are supported");
      return;
    }
    const toUpload = firstKind === "video" ? [picked[0]] : picked.filter((f) => f.type.startsWith("image/"));

    setUploading(true);
    try {
      const uploaded: MediaItem[] = [];
      for (const file of toUpload) {
        const result = await socialApi.uploadMedia(file);
        uploaded.push(result);
      }
      setMedia((cur) => (firstKind === "video" ? uploaded : [...cur.filter((m) => m.kind === "image"), ...uploaded]));
    } catch (e: any) {
      toast.error(e.message || "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeMedia = (url: string) => setMedia((cur) => cur.filter((m) => m.url !== url));

  const addHashtag = () => {
    const tag = hashtag.trim().replace(/^#/, "");
    if (!tag) return;
    setCaption((c) => `${c}${c && !c.endsWith("\n") ? " " : ""}#${tag}`);
    setHashtag("");
  };
  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    setCaption((c) => `${c}${c ? "\n\n" : ""}${url}`);
    setLink("");
  };

  const create = useMutation({
    mutationFn: (overrideSchedule: string | null) => {
      const effectiveSchedule = overrideSchedule !== null ? overrideSchedule : scheduleAt;
      const kind = hasVideo ? "video" : hasPhotos ? "photos" : "text";
      return socialApi.createPost({
        profile_username: profileUsername,
        kind,
        platforms,
        caption,
        media_urls: media.map((m) => m.url),
        media_type: canBeStory && isStory ? "STORIES" : undefined,
        scheduled_at: effectiveSchedule ? new Date(effectiveSchedule).toISOString() : undefined,
        campaign_id: campaignId || undefined,
      });
    },
    onSuccess: (post, overrideSchedule) => {
      qc.invalidateQueries({ queryKey: ["social-posts"] });
      setCaption("");
      setMedia([]);
      setIsStory(false);
      setScheduleAt("");
      setScheduleOpen(false);
      const wasScheduled = overrideSchedule !== null ? !!overrideSchedule : !!scheduleAt;
      toast.success(post.status === "failed" ? `Post failed: ${post.error}` : wasScheduled ? "Scheduled" : "Published");
    },
    onError: (err: any) => toast.error(err.message || "Could not create post"),
  });

  const togglePlatform = (p: string) =>
    setPlatforms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));

  const allSelected = connectedPlatforms.length > 0 && platforms.length === connectedPlatforms.length;
  const toggleAll = () => setPlatforms(allSelected ? [] : (connectedPlatforms as string[]));

  const canPublish = platforms.length > 0 && !uploading && !create.isPending;
  const blockReason = !profileUsername ? "Set a profile" : platforms.length === 0 ? "Pick at least one channel" : null;

  return (
    <div className="flex flex-col gap-3.5">
      {/* ---- Channels ---- */}
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-[13px] font-semibold">Channels</h3>
          <button onClick={toggleAll} className="flex items-center gap-1 text-[11.5px] font-medium text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]">
            {platforms.length}/{connectedPlatforms.length} <CheckCheck size={13} className={allSelected ? "text-[color:var(--sw-red)]" : ""} /> All
          </button>
        </div>

        {connectedAccounts.length === 0 ? (
          <p className="mt-3 text-[12.5px] text-[color:var(--sw-muted)]">No connected accounts yet — connect one from Manage → Connected Accounts.</p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {connectedAccounts.map((c: any) => {
              const meta = PLATFORM_META[c.platform];
              const checked = platforms.includes(c.platform);
              return (
                <label
                  key={c.id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 transition-colors ${
                    checked ? "border-[color:var(--sw-red)]/40 bg-[color:var(--sw-red)]/[0.06]" : "border-white/10 hover:border-white/20"
                  }`}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg" style={{ background: meta?.bg || "var(--sw-muted)" }}>
                    <PlatformIcon platform={c.platform} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium capitalize">{meta?.label || c.platform}</div>
                    <div className="truncate text-[11px] text-[color:var(--sw-muted)]">{c.handle ? `@${c.handle}` : c.display_name || profileUsername}</div>
                  </div>
                  <input type="checkbox" className="shrink-0" checked={checked} onChange={() => togglePlatform(c.platform)} />
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* ---- Compose + Preview ---- */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <h3 className="text-[13px] font-semibold">Compose</h3>
          <textarea
            className="sw-input mt-3 min-h-[110px]"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="New route alert: Nairobi to Lamu, now daily..."
          />

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide text-[color:var(--sw-muted)]"><Hash size={11} /> Hashtag</label>
              <div className="mt-1 flex gap-1.5">
                <input
                  className="sw-input flex-1"
                  placeholder="SkywardAirlines"
                  value={hashtag}
                  onChange={(e) => setHashtag(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addHashtag())}
                />
                <button type="button" className="sw-btn-secondary px-2.5!" onClick={addHashtag}>Add</button>
              </div>
            </div>
            <div>
              <label className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide text-[color:var(--sw-muted)]"><Link2 size={11} /> Link</label>
              <div className="mt-1 flex gap-1.5">
                <input
                  className="sw-input flex-1"
                  placeholder="https://..."
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLink())}
                />
                <button type="button" className="sw-btn-secondary px-2.5!" onClick={addLink}>Add</button>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <label className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide text-[color:var(--sw-muted)]"><Upload size={11} /> Media</label>
            <input ref={fileInputRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="mt-1 flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[12.5px] font-medium text-[color:var(--sw-muted)] transition-colors hover:text-[color:var(--sw-text)] disabled:opacity-60"
            >
              {uploading ? <Spinner size="sm" /> : <Upload size={14} />}
              {uploading ? "Uploading…" : "Upload photos or a video"}
            </button>

            {media.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {media.map((m) => (
                  <div key={m.url} className="relative size-20 overflow-hidden rounded-lg border border-white/10">
                    {m.kind === "image" ? <img src={m.url} alt="" className="size-full object-cover" /> : <video src={m.url} className="size-full object-cover" muted />}
                    <button type="button" onClick={() => removeMedia(m.url)} className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-black/70 text-white">
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {canBeStory && (
            <label className="mt-3 flex items-center gap-2 text-[12px] text-[color:var(--sw-muted)]">
              <input type="checkbox" checked={isStory} onChange={(e) => setIsStory(e.target.checked)} />
              Post as an Instagram Story
            </label>
          )}

          {scheduleOpen && (
            <div className="mt-3">
              <label className="sw-label">Schedule for</label>
              <input type="datetime-local" className="sw-input" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
            </div>
          )}

          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="sw-label">Profile</label>
              <input className="sw-input" value={profileUsername} onChange={(e) => setProfileUsername(e.target.value)} />
            </div>
            {!!campaigns?.length && (
              <div>
                <label className="sw-label">Campaign (optional)</label>
                <select className="sw-input" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
                  <option value="">No campaign</option>
                  {campaigns.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* ---- Preview ---- */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <h3 className="text-[13px] font-semibold">Preview</h3>
          {platforms.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center gap-2 py-10 text-center text-[12.5px] text-[color:var(--sw-muted)]">
              Pick a channel to preview how this post will look
            </div>
          ) : (
            <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#0b141a]">
              <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg" style={{ background: PLATFORM_META[platforms[0]]?.bg || "var(--sw-muted)" }}>
                  <PlatformIcon platform={platforms[0]} size={13} />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-semibold">Skyward Airlines</div>
                  <div className="text-[10.5px] text-[color:var(--sw-muted)]">@{profileUsername}</div>
                </div>
              </div>
              {media.length > 0 && (
                media[0].kind === "image"
                  ? <img src={media[0].url} alt="" className="aspect-square w-full object-cover" />
                  : <video src={media[0].url} className="aspect-square w-full object-cover" muted controls />
              )}
              <div className="p-3">
                <p className="whitespace-pre-line text-[12.5px] text-white/90">
                  {caption || <span className="text-[color:var(--sw-muted)]">Your caption will appear here…</span>}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---- Status bar ---- */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3">
        <span className="text-[12px] text-[color:var(--sw-muted)]">
          {blockReason ? <span className="text-amber-400">{blockReason}</span> : "Ready to publish"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="sw-btn-secondary flex items-center gap-1.5"
            onClick={() => {
              if (scheduleOpen && scheduleAt) {
                create.mutate(scheduleAt);
              } else {
                setScheduleOpen(true);
              }
            }}
            disabled={!canPublish}
          >
            <Clock size={14} /> {scheduleOpen && scheduleAt ? "Confirm schedule" : "Schedule"}
          </button>
          <button
            type="button"
            className="sw-btn-primary flex items-center gap-1.5"
            onClick={() => create.mutate(null)}
            disabled={!canPublish}
          >
            <Send size={14} /> {create.isPending ? "Publishing…" : "Publish now"}
          </button>
        </div>
      </div>
    </div>
  );
}
