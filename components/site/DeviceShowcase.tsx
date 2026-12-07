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
      <div className="absolute top-[9%] left-[6%] w-[82%] overflow-hidden rounded-lg border border-white/10 bg-[#0e0e10] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1">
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
      <div className="absolute right-[5%] bottom-[7%] w-[21%] rounded-[16%/7.5%] border border-white/15 bg-black p-[2.2%] shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2">
        <div className="relative aspect-[390/844] overflow-hidden rounded-[13%/6%]">
          <Image src={mobile} alt={`${name} website on mobile`} fill sizes="(min-width: 960px) 140px, 25vw" className="object-cover object-top" />
          <span aria-hidden className="absolute top-[2%] left-1/2 h-[3.2%] w-[34%] -translate-x-1/2 rounded-full bg-black" />
        </div>
      </div>
    </div>
  );
}
