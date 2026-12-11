"use client";

import Image from "next/image";

/**
 * Shared loading indicator — a spinning ring with the Skyward wing mark
 * fixed at the center, so every loading state in the app reads as branded
 * rather than a generic spinner. Sizes: "sm" (inline/button), "md"
 * (card/section), "lg" (full page).
 */
export function Spinner({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const px = size === "sm" ? 18 : size === "lg" ? 44 : 28;
  const logoPx = Math.round(px * 0.52);

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`} style={{ width: px, height: px }}>
      <svg
        className="absolute inset-0 animate-spin"
        style={{ width: px, height: px }}
        viewBox="0 0 24 24"
        fill="none"
        role="status"
        aria-label="Loading"
      >
        <circle cx="12" cy="12" r="9.5" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
        <path d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5" stroke="var(--sw-red)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {size !== "sm" && (
        <Image
          src="/brand/icon-512.png"
          alt=""
          width={logoPx}
          height={logoPx}
          className="relative rounded-full object-contain"
        />
      )}
    </span>
  );
}

/** Centered spinner filling a card/section — use in place of a bare "Loading..." string. */
export function SpinnerBlock({ label, minHeight = 120 }: { label?: string; minHeight?: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2.5 text-[color:var(--sw-muted)]"
      style={{ minHeight }}
    >
      <Spinner size="lg" />
      {label && <span className="text-[12.5px]">{label}</span>}
    </div>
  );
}
