"use client";

import { useState } from "react";
import { Share2, X } from "lucide-react";
import { ConnectionsPanel } from "@/components/social/ConnectionsPanel";

/** Connected accounts sit behind a button instead of inline on the page —
 * staff open it only when they actually need to connect/check an account. */
export function ConnectionsPanelModal() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="sw-btn-secondary flex items-center gap-1.5 self-start"
      >
        <Share2 size={14} /> Connected accounts
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-8" onClick={() => setOpen(false)}>
          <div className="relative w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setOpen(false)}
              className="absolute -top-3 -right-3 z-10 flex size-8 items-center justify-center rounded-full border border-white/10 bg-[color:var(--sw-navy)] text-[color:var(--sw-muted)] hover:text-white"
              aria-label="Close"
            >
              <X size={15} />
            </button>
            <ConnectionsPanel />
          </div>
        </div>
      )}
    </>
  );
}
