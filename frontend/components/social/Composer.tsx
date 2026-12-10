"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PenSquare, Send } from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";

export function Composer() {
  const qc = useQueryClient();
  const { data: connections } = useQuery({ queryKey: ["social-connections"], queryFn: socialApi.listConnections });
  const connectedPlatforms = Array.from(new Set((connections || []).filter((c: any) => c.status === "connected").map((c: any) => c.platform)));

  const [profileUsername, setProfileUsername] = useState("skyward-airlines");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [photoUrls, setPhotoUrls] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [isStory, setIsStory] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");

  const hasVideo = videoUrl.trim().length > 0;
  const hasPhotos = photoUrls.trim().length > 0;
  const instagramOnly = platforms.length === 1 && platforms[0] === "instagram";
  const canBeStory = instagramOnly && (hasPhotos || hasVideo);

  const create = useMutation({
    mutationFn: () => {
      const kind = hasVideo ? "video" : hasPhotos ? "photos" : "text";
      const media_urls = hasVideo ? [videoUrl.trim()] : hasPhotos ? photoUrls.split(",").map((s) => s.trim()).filter(Boolean) : [];
      return socialApi.createPost({
        profile_username: profileUsername,
        kind,
        platforms,
        caption,
        media_urls,
        media_type: canBeStory && isStory ? "STORIES" : undefined,
        scheduled_at: scheduleAt ? new Date(scheduleAt).toISOString() : undefined,
      });
    },
    onSuccess: (post) => {
      qc.invalidateQueries({ queryKey: ["social-posts"] });
      setCaption("");
      setPhotoUrls("");
      setVideoUrl("");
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
        Write a caption and attach photos or a video. Both go out together in one post.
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

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="sw-label">Photo URLs (optional, comma separated)</label>
          <input
            className="sw-input"
            value={photoUrls}
            onChange={(e) => setPhotoUrls(e.target.value)}
            placeholder="https://..."
            disabled={hasVideo}
          />
        </div>
        <div>
          <label className="sw-label">Video URL (optional)</label>
          <input
            className="sw-input"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://..."
            disabled={hasPhotos}
          />
        </div>
      </div>
      <p className="mt-1 text-[11.5px] text-[color:var(--sw-muted)]">A post can carry photos or a video, not both at once; the caption goes with either.</p>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <label className={`flex items-center gap-2 text-[12.5px] ${canBeStory ? "text-[color:var(--sw-muted)]" : "text-white/20"}`}>
          <input type="checkbox" checked={isStory} disabled={!canBeStory} onChange={(e) => setIsStory(e.target.checked)} />
          Post as an Instagram Story
        </label>
        {!canBeStory && (hasPhotos || hasVideo) && (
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
        disabled={create.isPending || !platforms.length || !profileUsername}
      >
        <Send size={14} /> {create.isPending ? "Posting..." : scheduleAt ? "Schedule post" : "Post now"}
      </button>
    </div>
  );
}
