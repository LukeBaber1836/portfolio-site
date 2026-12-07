import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * A live site presented the way product pages demo themselves: a desktop browser
 * window with the phone view overlapping it, on a stage tinted with the brand colour.
 * Pattern after Solace UI's device-mockup hero and Magic UI's Safari frame (21st.dev).
 */
export function DeviceShowcase({
  name,
  url,
  desktop,
  mobile,
  accent,
  preload,
  className,
}: {
  name: string;
  url: string;
  desktop: string;
  mobile: string;
  /** Brand colour for the stage glow. */
  accent: string;
  preload?: boolean;
  className?: string;
}) {
  const domain = new URL(url).hostname.replace(/^www\./, "");
  return (
    <div
      className={cn("group relative isolate aspect-[16/11] overflow-hidden rounded-xl border border-line bg-surface", className)}
      style={{ ["--accent-stage" as string]: accent }}
    >
      {/* stage: brand glow from the top-left, hairline grid */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(70% 70% at 25% 0%, color-mix(in oklab, var(--accent-stage) 38%, transparent), transparent 70%), radial-gradient(50% 50% at 100% 100%, color-mix(in oklab, var(--accent-stage) 16%, transparent), transparent 70%)",
        }}
      />
      <div aria-hidden className="site-grid absolute inset-0 -z-10 opacity-60" />

      {/* desktop browser; runs off the bottom edge */}
      <div className="absolute top-[6%] left-[4%] w-[88%] overflow-hidden rounded-lg border border-white/10 bg-[#0e0e10] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1">
        <div className="flex h-5 sm:h-7 items-center gap-1.5 border-b border-white/[0.06] px-3">
          <span className="size-2 rounded-full bg-white/15" />
          <span className="size-2 rounded-full bg-white/15" />
          <span className="size-2 rounded-full bg-white/15" />
          <span className="mx-auto max-w-[50%] truncate rounded bg-white/[0.06] px-3 text-[10px] leading-4 text-fg-3">{domain}</span>
        </div>
        <div className="relative aspect-[16/10]">
          <Image
            src={desktop}
            alt={`${name} website on desktop`}
            fill
            preload={preload}
            sizes="(min-width: 960px) 560px, 90vw"
            className="object-cover object-top"
          />
        </div>
      </div>

      {/* phone, overlapping the bottom-right */}
      {/* Thin bezel; the screen has a status bar under the island so the site starts below it. */}
      <div className="absolute right-[3%] bottom-[5%] w-[23%] rounded-[15%/7%] border border-white/20 bg-black p-[3px] shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 sm:p-1">
        <div className="relative flex aspect-[390/844] flex-col overflow-hidden rounded-[13%/6%] bg-black">
          <div aria-hidden className="relative flex h-[6.5%] shrink-0 items-center justify-between px-[11%] text-[clamp(5px,0.75vw,9px)] font-semibold text-white">
            <span>9:41</span>
            <span className="absolute top-1/2 left-1/2 h-[55%] w-[32%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1a1a1c]" />
            <span className="flex items-center gap-[2px]">
              <span className="h-[0.7em] w-[1.6em] rounded-[2px] border border-white/80 p-px">
                <span className="block h-full w-3/4 rounded-[1px] bg-white" />
              </span>
            </span>
          </div>
          <div className="relative flex-1">
            <Image src={mobile} alt={`${name} website on mobile`} fill sizes="(min-width: 960px) 160px, 25vw" className="object-cover object-top" />
          </div>
        </div>
      </div>
    </div>
  );
}
