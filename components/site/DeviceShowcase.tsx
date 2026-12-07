"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { IPhoneMockup, iPhoneOuterSize } from "@/components/ui/iphone-mockup";
import { MacbookPro } from "@/components/ui/macbook-pro";
import { cn } from "@/lib/utils";

const PHONE = iPhoneOuterSize("15-pro");
/** Phone width as a share of the showcase width. */
const PHONE_SHARE = 0.2;

/**
 * A live site on a MacBook, with the phone view standing at its left. No card or
 * backdrop: the devices sit straight on the page. The iPhone mockup is fixed-size
 * (logical px), so it's scaled to the showcase width.
 */
export function DeviceShowcase({
  name,
  desktop,
  mobile,
  className,
}: {
  name: string;
  desktop: string;
  mobile: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale((e.contentRect.width * PHONE_SHARE) / PHONE.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn("group relative aspect-[100/57]", className)}>
      <MacbookPro
        src={desktop}
        role="img"
        aria-label={`${name} website on desktop`}
        className="absolute top-0 right-0 h-auto w-[88%] text-black drop-shadow-[0_30px_40px_rgb(0_0_0/0.45)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1"
      />
      <div
        className="absolute bottom-[1%] left-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2"
        style={{ width: PHONE.width * scale, height: PHONE.height * scale }}
      >
        <IPhoneMockup model="15-pro" color="space-black" scale={scale} shadow="0 24px 50px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.3)">
          <div className="relative flex-1">
            <Image src={mobile} alt={`${name} website on mobile`} fill sizes="200px" className="object-cover object-top" />
          </div>
        </IPhoneMockup>
      </div>
    </div>
  );
}
