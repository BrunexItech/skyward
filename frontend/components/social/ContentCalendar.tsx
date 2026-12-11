"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek, subMonths, subWeeks,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, FilePenLine, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { socialApi } from "@/lib/api";

type ViewMode = "month" | "week";

const STATUS_DOT: Record<string, string> = {
  published: "bg-emerald-400",
  scheduled: "bg-amber-400",
  publishing: "bg-[color:var(--sw-muted)]",
  failed: "bg-[color:var(--sw-red)]",
  partial: "bg-amber-400",
  draft: "bg-[color:var(--sw-muted)]",
};

function postDate(p: any): Date | null {
  const raw = p.scheduled_at || p.published_at || p.created_at;
  return raw ? new Date(raw) : null;
}

export function ContentCalendar() {
  const qc = useQueryClient();
  const { data: posts } = useQuery({ queryKey: ["social-posts"], queryFn: socialApi.listPosts });
  const [mode, setMode] = useState<ViewMode>("month");
  const [anchor, setAnchor] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [draftOpen, setDraftOpen] = useState(false);
  const [draftCaption, setDraftCaption] = useState("");

  const saveDraft = useMutation({
    mutationFn: () =>
      socialApi.createPost({
        profile_username: "skyward-airlines",
        kind: "text",
        platforms: [],
        caption: draftCaption,
        scheduled_at: selectedDay ? selectedDay.toISOString() : undefined,
        save_as_draft: true,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["social-posts"] });
      setDraftCaption("");
      setDraftOpen(false);
      toast.success("Draft saved");
    },
    onError: (err: any) => toast.error(err.message || "Could not save draft"),
  });

  const days = useMemo(() => {
    if (mode === "month") {
      const start = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 });
      const end = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
    const start = startOfWeek(anchor, { weekStartsOn: 1 });
    const end = endOfWeek(anchor, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [mode, anchor]);

  const postsByDay = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const p of posts || []) {
      const d = postDate(p);
      if (!d) continue;
      const key = format(d, "yyyy-MM-dd");
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return map;
  }, [posts]);

  const goPrev = () => setAnchor((a) => (mode === "month" ? subMonths(a, 1) : subWeeks(a, 1)));
  const goNext = () => setAnchor((a) => (mode === "month" ? addMonths(a, 1) : addWeeks(a, 1)));

  const selectedPosts = selectedDay ? postsByDay.get(format(selectedDay, "yyyy-MM-dd")) || [] : [];

  return (
    <div className="sw-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[0.95rem] font-semibold">
          <CalendarDays size={16} className="text-[color:var(--sw-red)]" /> Content calendar
        </h3>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-white/10 p-0.5 text-[12px]">
            <button
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${mode === "month" ? "bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "text-[color:var(--sw-muted)]"}`}
              onClick={() => setMode("month")}
            >
              Month
            </button>
            <button
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${mode === "week" ? "bg-[color:var(--sw-red)]/15 text-[color:var(--sw-red)]" : "text-[color:var(--sw-muted)]"}`}
              onClick={() => setMode("week")}
            >
              Week
            </button>
          </div>
          <button className="flex size-7 items-center justify-center rounded-lg border border-white/10 text-[color:var(--sw-muted)] hover:text-white" onClick={goPrev}>
            <ChevronLeft size={14} />
          </button>
          <span className="min-w-[120px] text-center text-[13px] font-medium">
            {mode === "month" ? format(anchor, "MMMM yyyy") : `Week of ${format(startOfWeek(anchor, { weekStartsOn: 1 }), "MMM d")}`}
          </span>
          <button className="flex size-7 items-center justify-center rounded-lg border border-white/10 text-[color:var(--sw-muted)] hover:text-white" onClick={goNext}>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="text-center text-[11px] font-medium uppercase tracking-wide text-[color:var(--sw-muted)]">
            {d}
          </div>
        ))}
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const dayPosts = postsByDay.get(key) || [];
          const dimmed = mode === "month" && !isSameMonth(day, anchor);
          const selected = selectedDay && isSameDay(day, selectedDay);
          return (
            <button
              key={key}
              onClick={() => {
                setSelectedDay(day);
                setDraftOpen(false);
              }}
              className={`flex flex-col items-start gap-1 rounded-lg border p-1.5 text-left transition-colors ${
                mode === "week" ? "min-h-[110px]" : "min-h-[70px]"
              } ${selected ? "border-[color:var(--sw-red)]/40 bg-[color:var(--sw-red)]/10" : "border-white/10 hover:border-white/20"} ${dimmed ? "opacity-35" : ""}`}
            >
              <span className={`text-[11.5px] ${isToday(day) ? "font-bold text-[color:var(--sw-red)]" : "text-[color:var(--sw-muted)]"}`}>
                {format(day, "d")}
              </span>
              <div className="flex w-full flex-col gap-0.5">
                {dayPosts.slice(0, mode === "week" ? 4 : 2).map((p) => (
                  <div key={p.id} className="flex items-center gap-1 truncate text-[10.5px] text-white/80">
                    <span className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[p.status] || STATUS_DOT.draft}`} />
                    <span className="truncate">{p.caption || "(no caption)"}</span>
                  </div>
                ))}
                {dayPosts.length > (mode === "week" ? 4 : 2) && (
                  <span className="text-[10px] text-[color:var(--sw-muted)]">+{dayPosts.length - (mode === "week" ? 4 : 2)} more</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {selectedDay && (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-[13px] font-semibold">{format(selectedDay, "EEEE, MMMM d")}</h4>
            {!draftOpen && (
              <button
                onClick={() => setDraftOpen(true)}
                className="flex items-center gap-1 text-[12px] font-medium text-[color:var(--sw-red)] hover:underline"
              >
                <Plus size={13} /> New draft
              </button>
            )}
          </div>

          {selectedPosts.length === 0 && !draftOpen ? (
            <p className="mt-2 text-[12.5px] text-[color:var(--sw-muted)]">Nothing scheduled or posted on this day.</p>
          ) : (
            <div className="mt-2 divide-y divide-white/10">
              {selectedPosts.map((p: any) => (
                <div key={p.id} className="flex items-start gap-2.5 py-2">
                  <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${STATUS_DOT[p.status] || STATUS_DOT.draft}`} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px]">{p.caption || "(no caption)"}</div>
                    <div className="mt-0.5 text-[11.5px] text-[color:var(--sw-muted)]">
                      {p.platforms.join(", ")} · {p.status}{p.media_type === "STORIES" ? " · Story" : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {draftOpen && (
            <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.02] p-3">
              <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-[color:var(--sw-muted)]">
                <FilePenLine size={12} /> Draft idea for this day
              </label>
              <textarea
                className="sw-input mt-1.5 min-h-[70px]"
                placeholder="A rough idea or caption — no need to pick media or platforms yet."
                value={draftCaption}
                onChange={(e) => setDraftCaption(e.target.value)}
              />
              <div className="mt-2 flex items-center gap-2">
                <button
                  className="sw-btn-primary"
                  onClick={() => saveDraft.mutate()}
                  disabled={saveDraft.isPending || !draftCaption.trim()}
                >
                  {saveDraft.isPending ? "Saving…" : "Save draft"}
                </button>
                <button className="sw-btn-secondary" onClick={() => setDraftOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
