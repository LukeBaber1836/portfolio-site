"use client";

import { useState } from "react";
import { Building2, Globe } from "lucide-react";

import { initials } from "@/lib/format";
import { faviconForUrl } from "@/lib/references/preview";
import { cn } from "@/lib/utils";

type FallbackKind = "building" | "globe" | "initials";
type Size = "xs" | "sm" | "md";

const FRAME_SIZE: Record<Size, string> = {
  xs: "size-5 rounded-[5px]",
  sm: "size-6 rounded-md",
  md: "size-8 rounded-md",
};

const IMG_SIZE: Record<Size, string> = {
  xs: "size-3.5 rounded-[3px]",
  sm: "size-4 rounded-[3px]",
  md: "size-4.5 rounded-[3px]",
};

const ICON_SIZE: Record<Size, string> = {
  xs: "size-3.5",
  sm: "size-3.5",
  md: "size-4",
};

/**
 * Standard website favicon badge used across client rows, project rows/cards,
 * headers, and the portal business switcher. Accepts either a website `url`
 * or a pre-resolved `faviconUrl`, and falls back cleanly on missing or broken images.
 */
export function SiteFavicon({
  url,
  faviconUrl,
  fallback = "building",
  label,
  size = "md",
  framed = true,
  active = false,
  className,
}: {
  url?: string | null;
  faviconUrl?: string | null;
  fallback?: FallbackKind;
  /** Used when `fallback="initials"`. */
  label?: string;
  size?: Size;
  /** Renders the icon inside a subtle hairline tile (default true). */
  framed?: boolean;
  /** Highlights the tile with the gold accent ring (e.g. active business in switcher). */
  active?: boolean;
  className?: string;
}) {
  const [broken, setBroken] = useState<Record<string, true>>({});
  const resolved = faviconUrl ?? (url ? faviconForUrl(url) : null);
  const src = resolved && !broken[resolved] ? resolved : null;

  const fallbackNode =
    fallback === "initials" && label ? (
      <span className="text-[10px] font-semibold tracking-tight">{initials(label)}</span>
    ) : fallback === "globe" ? (
      <Globe className={cn(ICON_SIZE[size], "shrink-0 text-fg-3")} strokeWidth={1.75} aria-hidden />
    ) : (
      <Building2 className={cn(ICON_SIZE[size], "shrink-0 text-fg-3")} strokeWidth={1.75} aria-hidden />
    );

  const imgNode = src ? (
    <img
      src={src}
      alt=""
      onError={() => setBroken((prev) => (prev[src] ? prev : { ...prev, [src]: true }))}
      className={cn(framed ? IMG_SIZE[size] : "size-4 rounded-[3px]", "shrink-0 object-contain")}
    />
  ) : null;

  if (!framed) {
    if (imgNode) {
      return (
        <span
          aria-hidden
          className={cn(
            "inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]",
            className,
          )}
        >
          {imgNode}
        </span>
      );
    }
    return (
      <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center", className)}>
        {fallbackNode}
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden border transition-colors",
        FRAME_SIZE[size],
        imgNode
          ? active
            ? "border-accent/50 bg-white ring-1 ring-accent/40"
            : "border-white/10 bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]"
          : active
            ? "border-accent/25 bg-accent/15 text-accent"
            : "border-line bg-white/[0.04] text-fg-2",
        className,
      )}
    >
      {imgNode ?? fallbackNode}
    </span>
  );
}
