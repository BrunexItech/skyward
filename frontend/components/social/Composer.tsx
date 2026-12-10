"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PenSquare, Send, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";

type MediaItem = { url: string; kind: "image" | "video" };

export function Composer() {
  const qc = useQueryClient();
  const { data: connections } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections });
  const connectedPlatforms = Array.from(new Set((connections || []).filter((c: any) => c.status === "connected").map((c: any) => c.platform)));

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileUsername, setProfileUsername] = useState("skyward-airlines");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isStory, setIsStory] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");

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
    // A video stands alone; photos can be several, but mixing with an
    // existing video (or picking several videos at once) isn't supported.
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

  const create = useMutation({
    mutationFn: () => {
      const kind = hasVideo ? "video" : hasPhotos ? "photos" : "text";
      return socialApi.createPost({
        profile_username: profileUsername,
        kind,
        platforms,
        caption,
        media_urls: media.map((m) => m.url),
        media_type: canBeStory && isStory ? "STORIES" : undefined,
        scheduled_at: scheduleAt ? new Date(scheduleAt).toISOString() : undefined,
      });
    },
    onSuccess: (post) => {
      qc.invalidateQueries({ queryKey: ["social-posts"] });
      setCaption("");
      setMedia([]);
      setIsStory(false);
      setScheduleAt("");
      toast.success(post.status === "failed" ? `Post failed: ${post.error}` : scheduleAt ? "Scheduled" : "Posted");
    },
    onError: (err: any) => toast.error(err.message || "Could not create post"),
  });

  const togglePlatform = (p: string) =>
    setPlatforms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));

  return (
    <div className="sw-card sw-card-interactive p-5">
      <div className="flex items-center gap-2.5">
        <span className="sw-icon-chip size-9">
          <PenSquare size={16} />
        </span>
        <h3 className="text-[0.95rem] font-semibold">Compose</h3>
      </div>
      <p className="mt-1 text-[12.5px] text-[color:var(--sw-muted)]">
        Write a caption and upload photos or a video. Both go out together in one post.
      </p>

      <div className="mt-4">
        <label className="sw-label">Profile</label>
        <input className="sw-input" value={profileUsername} onChange={(e) => setProfileUsername(e.target.value)} />
      </div>

      <div className="mt-3">
        <label className="sw-label">Platforms</label>
        {connectedPlatforms.length === 0 ? (
          <p className="text-[12.5px] text-[color:var(--sw-muted)]">No connected accounts yet. Connect one above first.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {connectedPlatforms.map((p: any) => (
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
        )}
      </div>

      <div className="mt-3">
        <label className="sw-label">Caption</label>
        <textarea className="sw-input min-h-[90px]" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="New route alert: Nairobi to Lamu, now daily..." />
      </div>

      <div className="mt-3">
        <label className="sw-label">Photos or video</label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[12.5px] font-medium text-[color:var(--sw-muted)] transition-colors hover:text-[color:var(--sw-text)] disabled:opacity-60"
        >
          {uploading ? <Spinner size="sm" /> : <Upload size={14} />}
          {uploading ? "Uploading…" : "Upload photos or a video"}
        </button>
        <p className="mt-1 text-[11.5px] text-[color:var(--sw-muted)]">
          Pick several photos at once, or one video — not both in the same post.
        </p>

        {media.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {media.map((m) => (
              <div key={m.url} className="relative size-20 overflow-hidden rounded-lg border border-white/10">
                {m.kind === "image" ? (
                  <img src={m.url} alt="" className="size-full object-cover" />
                ) : (
                  <video src={m.url} className="size-full object-cover" muted />
                )}
                <button
                  type="button"
                  onClick={() => removeMedia(m.url)}
                  className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-black/70 text-white"
                >
                  <X size={11} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <label className={`flex items-center gap-2 text-[12.5px] ${canBeStory ? "text-[color:var(--sw-muted)]" : "text-white/20"}`}>
          <input type="checkbox" checked={isStory} disabled={!canBeStory} onChange={(e) => setIsStory(e.target.checked)} />
          Post as an Instagram Story
        </label>
        {!canBeStory && media.length > 0 && (
          <span className="text-[11.5px] text-[color:var(--sw-muted)]">Stories need Instagram selected on its own.</span>
        )}
      </div>

      <div className="mt-3">
        <label className="sw-label">Schedule for later (optional)</label>
        <input
          type="datetime-local"
          className="sw-input"
          value={scheduleAt}
          onChange={(e) => setScheduleAt(e.target.value)}
        />
      </div>

      <button
        className="sw-btn-primary mt-4 flex items-center gap-1.5"
        onClick={() => create.mutate()}
        disabled={create.isPending || uploading || !platforms.length || !profileUsername}
      >
        <Send size={14} /> {create.isPending ? "Posting..." : scheduleAt ? "Schedule post" : "Post now"}
      </button>
    </div>
  );
}
