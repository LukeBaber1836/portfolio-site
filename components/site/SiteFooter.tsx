import Link from "next/link";

import { CONTACT, SOCIALS, siteLinks } from "./contact-info";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="container mx-auto grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Link href="/" className="text-2xl font-semibold tracking-tight">
            Luke<span className="text-accent">.</span>
          </Link>
          <p className="text-sm leading-6 text-fg-2">Websites and automation. {CONTACT.location}.</p>
        </div>

        <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
          <p className="mb-1 text-xs text-fg-3">Pages</p>
          {siteLinks.map((l) => (
            <Link key={l.path} href={l.path} className="w-fit text-fg-2 transition-colors hover:text-white">
              {l.name}
            </Link>
          ))}
          <Link href="/login" className="w-fit text-fg-2 transition-colors hover:text-white">
            Client login
          </Link>
        </nav>

        <div className="flex flex-col gap-2 text-sm">
          <p className="mb-1 text-xs text-fg-3">Say hello</p>
          <a href={`mailto:${CONTACT.email}`} className="w-fit text-fg-2 transition-colors hover:text-white">
            {CONTACT.email}
          </a>
          <div className="mt-2 flex gap-1">
            {SOCIALS.map(({ label, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="flex size-9 items-center justify-center rounded-md text-fg-2 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="container mx-auto flex flex-wrap justify-between gap-2 border-t border-line py-5 text-xs text-fg-3">
        <span>© {new Date().getFullYear()} Luke Baber</span>
      </div>
    </footer>
  );
}
