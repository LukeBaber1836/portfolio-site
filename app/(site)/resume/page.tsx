"use client";

import React from "react";

import Image from "next/image";
import { FiDownload } from "react-icons/fi";

import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { CONTACT } from "@/components/site/contact-info";

const experience = {
  icon: "/assets/resume/badge.svg",
  title: "My Experience",
  description:
    "I have worked in a variety of industries, giving me a well rounded background.",
  items: [
    {
      company: "PostHog",
      url: "https://posthog.com",
      logo: { src: "/images/logos/posthog.svg", className: "" },
      position: "Technical Customer Success Manager",
      duration: "June, 2026 - Present",
    },
    {
      company: "IBM",
      url: "https://www.ibm.com",
      logo: { src: "/images/logos/ibm.svg", className: "bg-white p-1.5" },
      position: "Technical Sales Engineer",
      duration: "July, 2023 - May, 2025",
    },
    {
      company: "Dematic",
      url: "https://www.dematic.com",
      logo: { src: "/images/logos/dematic.png", className: "bg-white p-1" },
      position: "Controls Engineer Intern",
      duration: "Summer of 2022",
    },
    {
      company: "Tyler Cellphone Computer Repair",
      position: "Electronics Technician",
      duration: "Summer of 2021",
    },
    {
      company: "Chick-fil-A",
      url: "https://www.chick-fil-a.com",
      logo: { src: "/images/logos/chick-fil-a.png", className: "bg-white p-1" },
      position: "Team Member",
      duration: "May 2017 - August, 2019",
    },
  ],
};

const education = {
  icon: "/assets/resume/cap.svg",
  title: "My Education",
  description:
    "I believe education is a lifelong endevour even after graduation from University.  Learning never stops.",
  items: [
    {
      institution: "Texas A&M University",
      url: "https://www.tamu.edu",
      logo: { src: "/images/logos/texas-am.svg", className: "bg-white p-1.5" },
      degree: "B.S. Mechatronics Engineering",
      duration: "August, 2019 - May, 2023",
    },
    {
      institution: "The App Brewery",
      url: "https://www.appbrewery.com",
      logo: { src: "/images/logos/app-brewery.png", className: "bg-white" },
      degree: "Full Stack Web Development Bootcamp",
      duration: "2024",
    },
  ],
};

const skills = {
  title: "My Skills",
  description:
    "I have a diverse set of skills that I have acquired through my education, continual learning, and work experience.",
  // Brand logos in public/images/skills (Devicon / Simple Icons / the brand's own mark).
  items: [
    { name: "Python", logo: "/images/skills/python.svg" },
    { name: "FastAPI", logo: "/images/skills/fastapi.svg" },
    { name: "ReactJS", logo: "/images/skills/react.svg" },
    { name: "Tailwind CSS", logo: "/images/skills/tailwind.svg" },
    { name: "Framer Motion", logo: "/images/skills/framer-motion.svg" },
    { name: "HTML", logo: "/images/skills/html.svg" },
    { name: "CSS", logo: "/images/skills/css.svg" },
    { name: "TypeScript", logo: "/images/skills/typescript.svg" },
    { name: "NextJS", logo: "/images/skills/nextjs.svg" },
    { name: "NodeJS", logo: "/images/skills/nodejs.svg" },
    { name: "JavaScript", logo: "/images/skills/javascript.svg" },
    { name: "PostgreSQL", logo: "/images/skills/postgresql.svg" },
    { name: "Neon", logo: "/images/skills/neon.svg" },
    { name: "Terraform", logo: "/images/skills/terraform.svg" },
    { name: "shadcn/ui", logo: "/images/skills/shadcn.svg" },
    { name: "Bootstrap", logo: "/images/skills/bootstrap.svg" },
    { name: "GitHub", logo: "/images/skills/github.svg" },
    { name: "Git", logo: "/images/skills/git.svg" },
    { name: "GitHub Actions", logo: "/images/skills/github-actions.svg" },
    { name: "Figma", logo: "/images/skills/figma.svg" },
    { name: "Java", logo: "/images/skills/java.svg" },
    { name: "C++", logo: "/images/skills/cplusplus.svg" },
    { name: "Stripe API", logo: "/images/skills/stripe.svg" },
    { name: "PostHog", logo: "/images/skills/posthog.svg" },
    { name: "Resend", logo: "/images/skills/resend.svg" },
    { name: "n8n", logo: "/images/skills/n8n.svg" },
    { name: "Ollama", logo: "/images/skills/ollama.svg" },
    { name: "GitHub Copilot", logo: "/images/skills/copilot.svg" },
    { name: "Claude Code", logo: "/images/skills/claude.svg" },
    { name: "AWS", logo: "/images/skills/aws.svg" },
    { name: "Vercel", logo: "/images/skills/vercel.svg" },
    { name: "Arduino", logo: "/images/skills/arduino.svg" },
  ],
};

/** Rounded square with the employer's mark; initials when there's no logo. */
function CompanyLogo({ company, logo, url }: { company: string; logo?: { src: string; className: string }; url?: string }) {
  const tile = (
    <span
      className={`relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-line ${logo ? "bg-surface" : "bg-white"}`}
    >
      {logo ? (
        <span className={`absolute inset-0 ${logo.className}`}>
          <span className="relative block size-full">
            <Image src={logo.src} alt={`${company} logo`} fill sizes="44px" className="object-contain" />
          </span>
        </span>
      ) : (
        <span className="text-xs font-semibold text-black" aria-hidden>
          {company
            .split(" ")
            .slice(0, 2)
            .map((w) => w[0])
            .join("")}
        </span>
      )}
    </span>
  );
  if (!url) return tile;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${company} website`}
      className="rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      {tile}
    </a>
  );
}

function Section({ title, children, delay = 0 }: { title: string; children: React.ReactNode; delay?: number }) {
  return (
    <Reveal delay={delay} as="section" className="border-t border-line pt-6">
      <h2 className="text-sm text-fg-2">{title}</h2>
      <div className="mt-4">{children}</div>
    </Reveal>
  );
}

const Resume = () => {
  return (
    <div className="container mx-auto grid gap-12 pt-14 pb-20 lg:grid-cols-[300px_1fr] xl:gap-20 xl:pt-20 xl:pb-28">
      <Reveal className="lg:sticky lg:top-10 lg:self-start">
        <div className="relative aspect-square w-full max-w-[300px] overflow-hidden rounded-xl border border-line bg-surface">
          <Image src="/images/luke-headshot.png" alt="Luke Baber" fill sizes="300px" className="object-cover object-top grayscale" />
        </div>
        <h1 className="mt-6 text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-white">Luke Baber</h1>
        <dl className="mt-6 flex flex-col gap-2 text-sm">
          {[
            ["Location", CONTACT.location],
            ["Email", CONTACT.email],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-line pb-2">
              <dt className="text-fg-3">{k}</dt>
              <dd className="truncate text-white/90">{v}</dd>
            </div>
          ))}
        </dl>
        <Button asChild size="xl" className="mt-8 w-full">
          <a href="/files/resume_lukebaber_2025.pdf" download target="_blank">
            Download CV
            <FiDownload />
          </a>
        </Button>
      </Reveal>

      <div className="flex flex-col gap-12">
        <Section title="Experience">
          <ol className="flex flex-col">
            {experience.items.map((item) => (
              <li
                key={item.company}
                className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[auto_1fr_auto] sm:gap-x-6"
              >
                <CompanyLogo company={item.company} logo={item.logo} url={item.url} />
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-white">{item.position}</p>
                  <p className="text-sm text-fg-2">{item.company}</p>
                </div>
                <p className="col-start-2 text-sm tabular-nums text-fg-3 sm:col-start-auto sm:text-right">{item.duration}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Education" delay={0.05}>
          <ol className="flex flex-col">
            {education.items.map((item) => (
              <li
                key={item.institution}
                className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[auto_1fr_auto] sm:gap-x-6"
              >
                <CompanyLogo company={item.institution} logo={item.logo} url={item.url} />
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-white">{item.degree}</p>
                  <p className="text-sm text-fg-2">{item.institution}</p>
                </div>
                <p className="col-start-2 text-sm tabular-nums text-fg-3 sm:col-start-auto sm:text-right">{item.duration}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Skills" delay={0.1}>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {skills.items.map((skill) => (
              <li
                key={skill.name}
                className="group flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-3 text-[13px] text-fg-2 sm:px-3.5 sm:py-3.5 sm:text-[15px] lg:text-sm xl:text-[15px] transition-colors hover:border-line-strong hover:text-white"
              >
                {/* Grayscale at rest, the brand's own colours on hover. */}
                <img
                  src={skill.logo}
                  alt=""
                  width={24}
                  height={24}
                  className="size-5 shrink-0 object-contain opacity-60 sm:size-6 grayscale transition-[filter,opacity] duration-200 group-hover:opacity-100 group-hover:grayscale-0"
                />
                <span className="truncate">{skill.name}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
};

export default Resume;
