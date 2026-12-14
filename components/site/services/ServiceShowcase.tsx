"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useInView, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { AutomationFlowVisual } from "./AutomationFlowVisual";
import { PrintStoryVisual } from "./PrintStoryVisual";
import { WebsiteBuildVisual } from "./WebsiteBuildVisual";

/* Visuals that play a story and report which point it's on. */
const STORIES = {
  website: WebsiteBuildVisual,
  automation: AutomationFlowVisual,
  print: PrintStoryVisual,
};

type Cta = { label: string; href: string };

type ShowcaseProps = {
  id: string;
  title: string;
  /** Selling points, lit in turn by the animation beside them, then a call to action. */
  points: string[];
  story: keyof typeof STORIES;
  cta: Cta;
};

/** One service: its pitch on the left, shown (not described) on the right. */
export function ServiceShowcase(props: ShowcaseProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduced = useReducedMotion() ?? false;
  const { id, title, points, story, cta } = props;

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={`${id}-title`}
      // The story visuals' overlays spill past their column; clip sideways only.
      className="scroll-mt-20 overflow-x-clip border-line [&:not(:first-of-type)]:border-t"
    >
      <div className="container mx-auto grid grid-cols-[minmax(0,1fr)] gap-8 py-16 lg:grid-cols-[0.78fr_1.22fr] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-10 xl:gap-x-20 xl:py-24">
        <header className="lg:col-start-1 lg:row-start-1">
          <h2
            id={`${id}-title`}
            className="text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-white xl:text-[44px]"
          >
            {title}
          </h2>
        </header>

        <PointsShowcase points={points} story={story} cta={cta} active={inView && !reduced} reduced={reduced} />
      </div>
    </section>
  );
}

/** Websites, automation, 3D: the points light up as the animation reaches each one. */
function PointsShowcase({
  points,
  story,
  cta,
  active,
  reduced,
}: {
  points: string[];
  story: keyof typeof STORIES;
  cta: Cta;
  active: boolean;
  reduced: boolean;
}) {
  const [phase, setPhase] = useState(-1);
  const Story = STORIES[story];

  return (
    <>
      {/* Stacked (below lg), the animation runs edge to edge; beside the points it keeps its column. */}
      <div className="ml-[calc(50%-50vw)] w-screen lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:ml-0 lg:w-auto lg:self-center">
        <Story active={active} reduced={reduced} onPhase={setPhase} />
      </div>
      <div className="flex flex-col items-start lg:col-start-1 lg:row-start-2">
        {/* large statements; the one the animation is on comes forward, the rest fall back */}
        <ul className="flex flex-col gap-4 xl:gap-5">
          {points.map((p, i) => (
            <li
              key={p}
              className={cn(
                "text-[21px] leading-[1.3] tracking-[-0.02em] transition-colors duration-500 xl:text-[25px]",
                phase === -1 ? "text-fg-2" : i === phase ? "text-white" : "text-fg-3",
              )}
            >
              {p}
            </li>
          ))}
        </ul>
        <Link
          href={cta.href}
          className="group mt-10 inline-flex items-center gap-2 border-b border-current pb-1 text-[15px] text-accent transition-colors hover:text-accent-strong xl:mt-12"
        >
          {cta.label}
          <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </>
  );
}
