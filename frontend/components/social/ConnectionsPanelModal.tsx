"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Share2, X } from "lucide-react";
import { ConnectionsPanel } from "@/components/social/ConnectionsPanel";

/** Connected accounts sit behind a button instead of inline on the page —
 * staff open it only when they actually need to connect/check an account.
 * Upload Post's connect flow redirects back here with ?connected=1, so we
 * auto-open this panel (and it auto-syncs on open) instead of leaving staff
 * on the plain social page wondering why nothing changed. */
export function ConnectionsPanelModal() {
  return (
    <Suspense fallback={null}>
      <ConnectionsPanelModalInner />
    </Suspense>
  );
}

function ConnectionsPanelModalInner() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("connected") === "1") {
      setOpen(true);
      router.replace("/dashboard/social");
    }
  }, [searchParams, router]);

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
