"use client";

import { useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { ContentCalendar } from "@/components/social/ContentCalendar";

/** Opens the content calendar in an overlay instead of sitting inline on
 * the page — keeps the composer and posts history as the page's main
 * focus, with the calendar one click away. */
export function ContentCalendarModal() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="sw-btn-secondary flex items-center gap-1.5 self-start"
      >
        <CalendarDays size={14} /> Content calendar
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-8" onClick={() => setOpen(false)}>
          <div
            className="relative w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute -top-3 -right-3 z-10 flex size-8 items-center justify-center rounded-full border border-white/10 bg-[color:var(--sw-navy)] text-[color:var(--sw-muted)] hover:text-white"
              aria-label="Close"
            >
              <X size={15} />
            </button>
            <ContentCalendar />
          </div>
        </div>
      )}
    </>
  );
}
