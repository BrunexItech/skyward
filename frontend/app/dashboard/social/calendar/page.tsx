"use client";

import { CalendarDays } from "lucide-react";
import { ContentCalendar } from "@/components/social/ContentCalendar";

export default function ContentCalendarPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <CalendarDays size={20} className="text-[color:var(--sw-red)]" /> Content calendar
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Everything scheduled, published or saved as a draft, in one view.
        </p>
      </div>
      <ContentCalendar />
    </div>
  );
}
