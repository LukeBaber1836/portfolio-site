import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CopyEmailButton } from "./CopyEmailButton";
import { Reveal } from "./Reveal";

/** Closing call to action shared by the marketing pages. */
export function FinalCTA({
  title = "Have a project in mind?",
  lede = "Tell me about it. I'll get back to you personally.",
}: {
  title?: string;
  lede?: string;
}) {
  return (
    <section className="container mx-auto pb-20 xl:pb-28">
      <Reveal>
        <div className="relative isolate overflow-hidden rounded-xl border border-line bg-surface px-6 py-14 text-center sm:px-12 xl:py-20">
          <div
            aria-hidden
            className="site-grid pointer-events-none absolute inset-0 -z-10"
            style={{ maskImage: "radial-gradient(ellipse 60% 80% at 50% 100%, #000 20%, transparent 75%)" }}
          />
          <h2 className="mx-auto max-w-[24ch] text-[28px] leading-[1.12] font-semibold tracking-[-0.03em] text-balance text-white sm:text-[36px] xl:text-[40px]">
            {title}
          </h2>
          <p className="mx-auto mt-4 max-w-[52ch] text-base leading-7 text-fg-2">{lede}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="xl">
              <Link href="/contact">
                Start a project
                <ArrowRight />
              </Link>
            </Button>
            <CopyEmailButton />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
