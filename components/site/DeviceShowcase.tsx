"use client";

import { useEffect, useRef, useState } from "react";
import {
  BatteryFull,
  ChevronLeft,
  Ellipsis,
  Plus,
  RotateCw,
  Share,
  SignalHigh,
  Wifi,
} from "lucide-react";

import { IPhoneMockup, iPhoneOuterSize } from "@/components/ui/iphone-mockup";
import { MacbookPro } from "@/components/ui/macbook-pro";
import { cn } from "@/lib/utils";

const PHONE = iPhoneOuterSize("15-pro");
/** Phone width as a share of the showcase width. */
const PHONE_SHARE = 0.22;

/**
 * A live site on a MacBook, with the phone view overlapping its bottom-right. No card or
 * backdrop: the devices sit straight on the page. The iPhone mockup is fixed-size
 * (logical px), so it's scaled to the showcase width.
 */
export function DeviceShowcase({
  name,
  url,
  desktop,
  mobile,
  className,
}: {
  name: string;
  url: string;
  desktop: string;
  mobile: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setScale((e.contentRect.width * PHONE_SHARE) / PHONE.width),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn("group relative isolate aspect-[650/400]", className)}>
      {/* faint white backlight behind the laptop, lifting it off the dark page */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-[-6%] top-[-10%] bottom-[-4%] -z-10 bg-[radial-gradient(closest-side,rgb(255_255_255/0.09),rgb(255_255_255/0.03)_55%,transparent)]"
      />
      <MacbookPro
        src={desktop}
        role="img"
        aria-label={`${name} website on desktop`}
        className="absolute inset-x-0 top-0 h-auto w-full text-black drop-shadow-[0_30px_40px_rgb(0_0_0/0.45)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1"
      />
      <div
        className="absolute right-[1%] bottom-[2%] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2"
        style={{ width: PHONE.width * scale, height: PHONE.height * scale }}
      >
        {/* `zoom`, not the mockup's transform scale: a transform leaves the full-size
            (~417×876) layout box behind, which overflowed the page and added scroll space. */}
        <div style={{ zoom: scale }}>
          <IPhoneMockup
            model="15-pro"
            color="space-black"
            scale={1}
            safeArea={false}
            screenBg="#0f0f11"
            innerShadow={false}
            shadow="0 0 90px 10px rgba(255,255,255,0.10), 0 0 0 2px rgba(255,255,255,0.07), 0 24px 50px rgba(0,0,0,0.55)"
          >
            <MobileBrowser domain={new URL(url).hostname.replace(/^www\./, "")}>
              {/* Plain <img> with the raw file: the work page pre-decodes these exact URLs, so
                switching projects shows them on the first frame (no blank flash). */}
              <img
                src={mobile}
                alt={`${name} website on mobile`}
                decoding="sync"
                className="absolute inset-0 size-full object-cover object-top"
              />
            </MobileBrowser>
          </IPhoneMockup>
        </div>
      </div>
    </div>
  );
}

/**
 * Mobile browser chrome inside the phone, in the phone's logical px (the mockup scales
 * the whole thing): status bar around the island, address bar, the page, and the
 * bottom toolbar above the home indicator.
 */
function MobileBrowser({
  domain,
  children,
}: {
  domain: string;
  children: React.ReactNode;
}) {
  const icon = { size: 24, strokeWidth: 1.75 };
  return (
    <div
      className="flex h-full flex-col bg-[#0f0f11] text-[#d4d4d8]"
      style={{
        fontFamily:
          '-apple-system, "SF Pro Text", "Helvetica Neue", system-ui, sans-serif',
      }}
      aria-hidden
    >
      {/* status bar: time left, signal/wifi/battery right; the island sits between */}
      <div className="flex h-[54px] shrink-0 items-center justify-between px-[34px] pt-[6px] text-white">
        <span className="w-[70px] text-[17px] font-semibold tracking-tight">
          9:41
        </span>
        <span className="flex w-[70px] items-center justify-end gap-[5px]">
          <SignalHigh size={18} strokeWidth={2.5} />
          <Wifi size={18} strokeWidth={2.5} />
          <BatteryFull size={26} strokeWidth={1.75} />
        </span>
      </div>
      {/* address bar */}
      <div className="flex h-[56px] shrink-0 items-center px-[12px] pb-[8px]">
        <div className="relative flex h-[44px] w-full items-center justify-center rounded-[12px] bg-[#232326]">
          <span className="text-[17px] text-white">{domain}</span>
          <RotateCw
            size={18}
            strokeWidth={2}
            className="absolute right-[14px] text-[#a1a1aa]"
          />
        </div>
      </div>
      {/* page */}
      <div className="relative flex-1 overflow-hidden bg-white">{children}</div>
      {/* toolbar; bottom padding leaves room for the home indicator */}
      <div className="flex h-[84px] shrink-0 items-start justify-around px-[8px] pt-[12px]">
        <ChevronLeft {...icon} />
        <Share {...icon} />
        <Plus {...icon} />
        <span className="grid size-[24px] place-items-center rounded-[5px] border-[1.75px] border-current text-[12px] font-semibold">
          1
        </span>
        <Ellipsis {...icon} />
      </div>
    </div>
  );
}
