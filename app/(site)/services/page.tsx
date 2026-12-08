import type { Metadata } from "next";

import { Reveal } from "@/components/site/Reveal";
import { SectionIntro } from "@/components/site/SectionIntro";
import { ServiceFaq } from "@/components/site/ServiceFaq";
import { ServiceShowcase } from "@/components/site/services/ServiceShowcase";

export const metadata: Metadata = {
  title: "Services · Luke Baber",
  description: "Custom websites, business automation, and 3D modelling and printing for small businesses.",
};

/* Points lit in turn by the animation beside them, one per act of its story. */
const STORIES = [
  {
    id: "websites",
    title: "Websites",
    story: "website" as const,
    points: [
      "Fully customized to fit your brand.",
      "Deep integration with your current workflows.",
      "Optimized for search engines and AI chatbots.",
    ],
    cta: { label: "Start a website", href: "/contact" },
  },
  {
    id: "automation",
    title: "Automation",
    story: "automation" as const,
    points: [
      "Triggered the moment something happens.",
      "Connected to the tools you already use.",
      "Watched, so nothing slips through.",
    ],
    cta: { label: "Automate a workflow", href: "/contact" },
  },
];

/* Each row is one stage of the visual beside it; `ms` is its time on screen. */
const SERVICES = [
  {
    id: "3d",
    title: "3D modelling & printing",
    promise: "From an idea to a part in your hand.",
    visual: "3d" as const,
    steps: [
      { title: "Modelled to the millimetre", body: "From a sketch, a photo, or the broken part.", ms: 3400 },
      { title: "Printed and test-fit", body: "Prototype it before you commit.", ms: 6000 },
      { title: "In your hand", body: "Finished parts and replacements.", ms: 3400 },
    ],
  },
];

export default function Services() {
  return (
    <>
      <h1 className="sr-only">Services</h1>
      {STORIES.map((s) => (
        <ServiceShowcase key={s.id} {...s} />
      ))}
      {SERVICES.map((s) => (
        <ServiceShowcase key={s.id} {...s} />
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
    </>
  );
}
