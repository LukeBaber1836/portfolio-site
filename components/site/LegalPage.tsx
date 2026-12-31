import Link from "next/link";

import { SectionIntro } from "@/components/site/SectionIntro";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/** Shared layout for /privacy and /terms: title, sticky contents list, hairline-split sections. */
export function LegalPage({
  title,
  lede,
  effective,
  other,
  sections,
}: {
  title: string;
  lede: React.ReactNode;
  effective: string;
  other: { label: string; href: string };
  sections: LegalSection[];
}) {
  return (
    <div className="container mx-auto pt-14 pb-20 xl:pt-20 xl:pb-28">
      <SectionIntro as="h1" title={title} lede={lede} />
      <p className="mt-5 text-sm text-fg-2">
        Effective {effective}. See also the <LegalLink href={other.href}>{other.label}</LegalLink>.
      </p>

      <div className="mt-12 grid gap-10 border-t border-line pt-10 lg:grid-cols-[240px_minmax(0,1fr)] xl:mt-16 xl:gap-20 xl:pt-14">
        <nav aria-label="On this page" className="hidden lg:sticky lg:top-10 lg:block lg:self-start">
          <ul className="flex flex-col text-sm">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex min-h-8 items-center rounded-md text-fg-2 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="max-w-[72ch] divide-y divide-line">
          {sections.map((s) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-title`}
              className="scroll-mt-8 space-y-4 py-10 text-[15px] leading-7 text-pretty text-fg-2 first:pt-0 last:pb-0"
            >
              <h2 id={`${s.id}-title`} className="text-xl font-semibold tracking-[-0.02em] text-white">
                {s.title}
              </h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Name on the left, explanation on the right. */
export function LegalRows({ rows }: { rows: { name: string; detail: React.ReactNode }[] }) {
  return (
    <dl className="divide-y divide-line border-y border-line">
      {rows.map((r) => (
        <div key={r.name} className="grid gap-1 py-4 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-6">
          <dt className="font-medium text-white">{r.name}</dt>
          <dd>{r.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LegalLink({ href, children }: { href: string; children: React.ReactNode }) {
  const className =
    "text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none";
  return href.startsWith("/") ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className}>
      {children}
    </a>
  );
}
