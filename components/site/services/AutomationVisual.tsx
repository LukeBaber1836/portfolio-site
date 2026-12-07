"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, Check, Clock, FileCheck2, Globe, LoaderCircle, MessageSquareText, Users, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** A node is a real tool (logo) or a generic trigger (Lucide icon). */
type Node = { tool: string; logo?: string; icon?: LucideIcon; action: string; detail: string };
type Flow = { name: string; runs: string; nodes: Node[] };

const logo = (name: string) => `/images/skills/${name}.svg`;

/** One example run per workflow, in the order of the list beside it. */
const FLOWS: Flow[] = [
  {
    name: "New lead",
    runs: "Runs on every enquiry",
    nodes: [
      { tool: "Website form", icon: Globe, action: "Quote request received", detail: "Jane Ortiz · deck cleaning" },
      { tool: "Claude", logo: logo("claude"), action: "Read and sorted", detail: "Hot lead · wants a date this week" },
      { tool: "Your CRM", icon: Users, action: "Contact created", detail: "Tagged: deck · Tyler" },
      { tool: "Resend", logo: logo("resend"), action: "Reply sent", detail: "With your booking link" },
    ],
  },
  {
    name: "Invoice",
    runs: "Runs when a job is marked done",
    nodes: [
      { tool: "Job tracker", icon: FileCheck2, action: "Job marked complete", detail: "Driveway · 1,200 sq ft" },
      { tool: "Stripe", logo: logo("stripe"), action: "Invoice created", detail: "$480.00 · due in 7 days" },
      { tool: "Resend", logo: logo("resend"), action: "Invoice emailed", detail: "Pay-by-card link included" },
      { tool: "n8n", logo: logo("n8n"), action: "Reminder scheduled", detail: "Day 7, only if unpaid" },
    ],
  },
  {
    name: "Booking",
    runs: "Runs on every new booking",
    nodes: [
      { tool: "Calendar", icon: CalendarCheck, action: "Booking made", detail: "Thu 10:00 · consultation" },
      { tool: "Resend", logo: logo("resend"), action: "Confirmation sent", detail: "Address and what to bring" },
      { tool: "n8n", logo: logo("n8n"), action: "Reminder queued", detail: "24 hours before" },
      { tool: "SMS", icon: MessageSquareText, action: "Day-of text queued", detail: "“On my way” at 9:40" },
    ],
  },
  {
    name: "Weekly report",
    runs: "Runs every Monday at 8:00",
    nodes: [
      { tool: "Schedule", icon: Clock, action: "Monday, 8:00", detail: "Last week's numbers" },
      { tool: "Stripe", logo: logo("stripe"), action: "Revenue pulled", detail: "Paid, pending, overdue" },
      { tool: "PostHog", logo: logo("posthog"), action: "Site traffic pulled", detail: "Visits and enquiries" },
      { tool: "Resend", logo: logo("resend"), action: "Report in your inbox", detail: "One page, before coffee" },
    ],
  },
];

const STAGGER = 0.85; // s between steps
const RUN = 0.45; // s a step spends running

/** A workflow running live: each step goes waiting → running → done, a pulse carrying the data down. */
export function AutomationVisual({ step }: { step: number; cycle: number }) {
  const flow = FLOWS[step % FLOWS.length];
  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface sm:aspect-[16/11]">
      <div className="flex items-center justify-between border-b border-line px-[4%] py-3 text-sm">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={flow.name}
            className="font-medium text-white"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
          >
            {flow.name}
            <span className="ml-3 font-normal text-fg-3">{flow.runs}</span>
          </motion.p>
        </AnimatePresence>
      </div>
      {/* keyed by flow, so every switch replays the run from the top */}
      <Run key={step} flow={flow} />
    </div>
  );
}

function Run({ flow }: { flow: Flow }) {
  // How far the run has got, in steps (fractional while a step is running).
  const [t, setT] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = window.setTimeout(() => setT(99), 0);
      return () => window.clearTimeout(id);
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const s = (now - start) / 1000;
      setT(s);
      if (s < flow.nodes.length * STAGGER + 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [flow]);

  return (
    <ol className="flex flex-1 flex-col justify-evenly px-[4%] py-[2%]">
      {flow.nodes.map((n, i) => {
        const begin = 0.25 + i * STAGGER;
        const state = t < begin ? "waiting" : t < begin + RUN ? "running" : "done";
        const last = i === flow.nodes.length - 1;
        return (
          <li key={i} className="relative grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3.5 py-[1.6%]">
            {/* connector to the next step, with the data pulse running down it */}
            {!last && (
              <span aria-hidden className="absolute top-[calc(50%+1.25rem)] left-5 h-[calc(100%-2.5rem)] w-px -translate-x-1/2 bg-line-strong">
                {t >= begin + RUN && t < begin + STAGGER + 0.25 && (
                  <motion.span
                    className="absolute left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-accent shadow-[0_0_8px_2px_rgb(243_208_118/0.6)]"
                    initial={{ top: "0%" }}
                    animate={{ top: "100%" }}
                    transition={{ duration: STAGGER - RUN + 0.25, ease: "easeInOut" }}
                  />
                )}
              </span>
            )}

            <span
              className={cn(
                "grid size-10 place-items-center rounded-lg border bg-surface-2 transition-colors duration-300",
                state === "running" ? "border-accent/70" : "border-line-strong",
              )}
            >
              {n.logo ? (
                <img src={n.logo} alt="" className={cn("size-5 transition-opacity", state === "waiting" && "opacity-40")} />
              ) : (
                n.icon && <n.icon className={cn("size-[18px] text-fg-2 transition-opacity", state === "waiting" && "opacity-40")} />
              )}
            </span>

            <div className={cn("min-w-0 transition-opacity duration-300", state === "waiting" && "opacity-45")}>
              <p className="truncate text-[13px] text-fg-3">{n.tool}</p>
              <p className="truncate text-[15px] font-medium text-white">{n.action}</p>
              <p className="truncate text-[13px] text-fg-2">{n.detail}</p>
            </div>

            {/* status: icon + word, never colour alone */}
            <span className="flex items-center justify-end gap-1.5 text-xs text-fg-3 sm:w-20">
              {state === "running" ? (
                <>
                  <LoaderCircle className="size-3.5 animate-spin text-accent" /> <span className="max-sm:sr-only">Running</span>
                </>
              ) : state === "done" ? (
                <>
                  <Check className="size-3.5 text-fg-2" /> <span className="max-sm:sr-only">Done</span>
                </>
              ) : (
                <>
                  <span className="size-3 rounded-full border border-fg-3/60" /> <span className="max-sm:sr-only">Waiting</span>
                </>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
