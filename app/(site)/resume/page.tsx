"use client";

import React from "react";
import {
  FaHtml5,
  FaCss3,
  FaJs,
  FaReact,
  FaFigma,
  FaNodeJs,
  FaStripe,
  FaJava,
  FaAws,
} from "react-icons/fa";
import {
  SiTailwindcss,
  SiNextdotjs,
  SiTypescript,
  SiGithub,
  SiPython,
  SiGit,
  SiOllama,
  SiGithubcopilot,
  SiCplusplus,
  SiPostgresql,
  SiTerraform,
  SiShadcnui,
  SiBootstrap,
  SiVercel,
  SiArduino,
  SiFastapi,
  SiGithubactions,
  SiNeon,
  SiPosthog,
  SiResend,
  SiClaude,
} from "react-icons/si";
import { TbBrandFramerMotion } from "react-icons/tb";
import { Workflow } from "lucide-react";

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
  items: [
    {
      icon: <SiPython />,
      name: "Python",
    },
    {
      icon: <SiFastapi />,
      name: "FastAPI",
    },
    {
      icon: <FaReact />,
      name: "ReactJS",
    },
    {
      icon: <SiTailwindcss />,
      name: "Tailwind CSS",
    },
    {
      icon: <TbBrandFramerMotion />,
      name: "Framer Motion",
    },
    {
      icon: <FaHtml5 />,
      name: "HTML",
    },
    {
      icon: <FaCss3 />,
      name: "CSS",
    },
    {
      icon: <SiTypescript />,
      name: "TypeScript",
    },
    {
      icon: <SiNextdotjs />,
      name: "NextJS",
    },
    {
      icon: <FaNodeJs />,
      name: "NodeJS",
    },
    {
      icon: <FaJs />,
      name: "JavaScript",
    },
    {
      icon: <SiPostgresql />,
      name: "PostgreSQL",
    },
    {
      icon: <SiNeon />,
      name: "Neon",
    },
    {
      icon: <SiTerraform />,
      name: "Terraform",
    },
    {
      icon: <SiShadcnui />,
      name: "shadcn/ui",
    },
    {
      icon: <SiBootstrap />,
      name: "Bootstrap",
    },
    {
      icon: <SiGithub />,
      name: "GitHub",
    },
    {
      icon: <SiGit />,
      name: "Git",
    },
    {
      icon: <SiGithubactions />,
      name: "GitHub Actions",
    },
    {
      icon: <FaFigma />,
      name: "Figma",
    },
    {
      icon: <FaJava />,
      name: "Java",
    },
    {
      icon: <SiCplusplus />,
      name: "C++",
    },
    {
      icon: <FaStripe />,
      name: "Stripe API",
    },
    {
      icon: <SiPosthog />,
      name: "PostHog",
    },
    {
      icon: <SiResend />,
      name: "Resend",
    },
    {
      icon: <Workflow size="1em" />,
      name: "n8n",
    },
    {
      icon: <SiOllama />,
      name: "Ollama",
    },
    {
      icon: <SiGithubcopilot />,
      name: "GitHub Copilot",
    },
    {
      icon: <SiClaude />,
      name: "Claude Code",
    },
    {
      icon: <FaAws />,
      name: "Amazon Web Services",
    },
    {
      icon: <SiVercel />,
      name: "Vercel",
    },
    {
      icon: <SiArduino />,
      name: "Arduino",
    },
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
                className="group flex items-center gap-2.5 rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-fg-2 transition-colors hover:border-line-strong hover:text-white"
              >
                <span className="text-base text-fg-3 transition-colors group-hover:text-accent">{skill.icon}</span>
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
