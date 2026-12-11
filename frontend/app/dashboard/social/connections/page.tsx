"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Share2 } from "lucide-react";
import { ConnectionsPanel } from "@/components/social/ConnectionsPanel";

export default function ConnectedAccountsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.5rem] font-bold">
          <Share2 size={20} className="text-[color:var(--sw-red)]" /> Connected accounts
        </h1>
        <p className="mt-1 text-[13px] text-[color:var(--sw-muted)]">
          Link Skyward's social profiles so posts and leads flow in automatically.
        </p>
      </div>
      <Suspense fallback={null}>
        <RedirectCleanup />
      </Suspense>
      <ConnectionsPanel />
    </div>
  );
}

/** Upload Post's connect flow redirects back here with ?connected=1 — the
 * panel itself already re-syncs on every mount, so all that's left to do is
 * tidy the URL. */
function RedirectCleanup() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("connected") === "1") {
      router.replace("/dashboard/social/connections");
    }
  }, [searchParams, router]);

  return null;
}
