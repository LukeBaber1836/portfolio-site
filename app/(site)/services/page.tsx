import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FinalCTA } from "@/components/site/FinalCTA";
import { Reveal } from "@/components/site/Reveal";
import { SectionIntro } from "@/components/site/SectionIntro";
import { ServiceFaq } from "@/components/site/ServiceFaq";

export const metadata: Metadata = {
  title: "Services · Luke Baber",
  description: "Custom websites, business automation, and 3D modelling and printing for small businesses.",
};

const PRIMARY = [
  {
    id: "websites",
    number: "01",
    title: "Websites",
    pitch: "Custom sites that load fast and bring in work.",
    included: [
      ["Custom design", "Made for your brand. No templates."],
      ["Fast everywhere", "Built on Next.js, quick on every phone."],
      ["Found on Google", "SEO basics done right from day one."],
      ["Analytics included", "Traffic and site health in your client portal."],
    ],
    fitLabel: "Good fit for",
    fit: ["Local businesses", "Restaurants and shops", "Product launches", "Outdated sites"],
  },
  {
    id: "automation",
    number: "02",
    title: "Automation",
    pitch: "The repetitive work, handled for you.",
    included: [
      ["Leads", "Captured, sorted and followed up automatically."],
      ["Invoices", "Sent, tracked, and chased when overdue."],
      ["Scheduling", "Confirmations and reminders without the back-and-forth."],
      ["Reports", "Your weekly numbers, in your inbox."],
    ],
    fitLabel: "Tools I work with",
    fit: ["n8n", "Python", "Stripe", "Google Workspace", "Your CRM"],
  },
  {
    id: "3d",
    number: "03",
    title: "3D modelling & printing",
    cta: "Talk about a 3D project",
    pitch: "From an idea to a part in your hand.",
    included: [
      ["Custom models", "Precise, print-ready CAD from a sketch or spec."],
      ["Prototypes", "Check fit and function before you commit."],
      ["Printing", "From file to finished part."],
      ["Replacement parts", "Broken or discontinued pieces, remade."],
    ],
    fitLabel: "Good fit for",
    fit: ["Inventors", "Small manufacturers", "Product launches", "Hobbyists"],
  },
];

export default function Services() {
  return (
    <>
      <h1 className="sr-only">Services</h1>
      {PRIMARY.map((s) => (
        <section key={s.id} id={s.id} className="scroll-mt-20 border-line [&:not(:nth-child(2))]:border-t">
          <div className="container mx-auto grid gap-10 py-16 lg:grid-cols-[0.85fr_1.15fr] xl:gap-16 xl:py-24">
            <Reveal className="lg:sticky lg:top-28 lg:self-start">
              <p className="text-sm tabular-nums text-fg-3">{s.number}</p>
              <h2 className="mt-3 text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-white xl:text-[44px]">{s.title}</h2>
              <p className="mt-4 text-lg leading-8 text-fg-2">{s.pitch}</p>
              <Button asChild variant="outlineGold" size="xl" className="mt-8">
                <Link href="/contact">
                  {"cta" in s ? s.cta : `Talk about ${s.title.toLowerCase()}`}
                  <ArrowRight />
                </Link>
              </Button>
            </Reveal>

            <div className="flex flex-col gap-6">
              <Reveal delay={0.06}>
                <ul className="overflow-hidden rounded-xl border border-line bg-surface">
                  {s.included.map(([title, body], i) => (
                    <li key={title} className="flex gap-4 border-line px-5 py-5 [&:not(:last-child)]:border-b sm:px-6">
                      <span className="mt-0.5 text-xs tabular-nums text-fg-3">{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <h3 className="text-[15px] font-medium text-white">{title}</h3>
                        <p className="mt-1 text-sm leading-6 text-fg-2">{body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={0.1}>
                <p className="text-xs text-fg-3">{s.fitLabel}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {s.fit.map((f) => (
                    <li key={f} className="rounded-md border border-line px-2.5 py-1 text-xs text-fg-2">
                      {f}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>
      ))}

      <section className="border-t border-line">
        <div className="container mx-auto grid gap-10 py-16 lg:grid-cols-[0.85fr_1.15fr] xl:gap-16 xl:py-24">
          <Reveal>
            <SectionIntro label="Questions" title="Good to know." />
          </Reveal>
          <Reveal delay={0.06}>
            <ServiceFaq />
          </Reveal>
        </div>
      </section>

      <FinalCTA />
    </>
  );
}
