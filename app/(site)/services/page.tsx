import type { Metadata } from "next";

import { Reveal } from "@/components/site/Reveal";
import { SectionIntro } from "@/components/site/SectionIntro";
import { ServiceFaq } from "@/components/site/ServiceFaq";
import { ServiceShowcase, type Step } from "@/components/site/services/ServiceShowcase";

export const metadata: Metadata = {
  title: "Services · Luke Baber",
  description: "Custom websites, business automation, and 3D modelling and printing for small businesses.",
};

/* Each row is one stage of the visual beside it; `ms` is its time on screen. */
const SERVICES: { id: string; title: string; promise: string; visual: "websites" | "automation" | "3d"; steps: Step[] }[] = [
  {
    id: "websites",
    title: "Websites",
    promise: "A site that brings you customers.",
    visual: "websites",
    steps: [
      { title: "Planned around your customers", body: "Laid out to turn visits into enquiries.", ms: 2600 },
      { title: "Designed for your brand", body: "Custom, never a template.", ms: 2800 },
      { title: "Fast on every phone", body: "Where most of your visitors are.", ms: 2800 },
      { title: "Found on Google", body: "Search basics done right from day one.", ms: 3600 },
    ],
  },
  {
    id: "automation",
    title: "Automation",
    promise: "Your busywork, done for you.",
    visual: "automation",
    steps: [
      { title: "Leads answered in minutes", body: "Every enquiry sorted and replied to.", ms: 4800 },
      { title: "Invoices that chase themselves", body: "Sent when the job's done, reminded if unpaid.", ms: 4800 },
      { title: "Bookings confirmed", body: "Confirmations and reminders, no back-and-forth.", ms: 4800 },
      { title: "Your week on one page", body: "Revenue and traffic, every Monday.", ms: 4800 },
    ],
  },
  {
    id: "3d",
    title: "3D modelling & printing",
    promise: "From an idea to a part in your hand.",
    visual: "3d",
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
      {SERVICES.map((s, i) => (
        <ServiceShowcase key={s.id} number={String(i + 1).padStart(2, "0")} {...s} />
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
