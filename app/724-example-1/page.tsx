import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Libre_Caslon_Display } from "next/font/google";

import { GoldLight } from "@/components/shared/GoldLight";

import { Film } from "./_components/Film";
import { Numbers } from "./_components/Numbers";
import { DeepPhoto, NightRise } from "./_components/Parallax";
import { BUILDS, EMAIL, MODEL_CREDIT, PHONE, PHONE_HREF, SITE, SOCIALS } from "./content";
import css from "./demo.module.css";

// A concept page for a client pitch. Reached by link only: not in any menu, not indexed.
export const metadata: Metadata = {
  title: "7:24 Development | Built on the rock",
  description: "Custom homes in East Texas. Scroll one up from bare dirt.",
  robots: { index: false, follow: false, nocache: true },
  appleWebApp: { title: "7:24 Development" },
};

export const viewport: Viewport = { themeColor: "#0a0c18" };

const caslon = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--font-caslon" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });

export default function Page() {
  return (
    <div className={`${caslon.variable} ${hanken.variable} ${css.page}`}>
      <GoldLight />
      <header className={css.bar}>
        <a href="#top" className={css.logo} aria-label="7:24 Development, back to the top">
          <span className={css["gold-brushed"]} />
        </a>
        <nav aria-label="Page">
          <a href="#homes">Homes</a>
          <a href="#about">About</a>
        </nav>
        <a className={`${css.button} ${css["gold-brushed"]}`} href={PHONE_HREF}>
          {PHONE}
        </a>
      </header>

      <main>
        <Film />

        <Numbers>
          <figure>
            <blockquote>
              “Everyone then who hears these words of mine and does them will be like a wise man who built his house on
              the rock.”
            </blockquote>
            <figcaption>Matthew 7:24</figcaption>
          </figure>
        </Numbers>

        <section className={css.builds} aria-label="What we build">
          <ul>
            {BUILDS.map((b) => (
              <li key={b.name}>
                {"src" in b ? (
                  <DeepPhoto src={b.src} alt={b.alt} at={b.at} sizes="(max-width: 820px) 100vw, 42vw" />
                ) : (
                  <span role="img" aria-label="7:24 Escapes, Outdoor Living" className={`${css.escapes} ${css["gold-brushed"]}`} />
                )}
                <h3>{b.name}</h3>
              </li>
            ))}
          </ul>
        </section>

        <section id="about" className={css.about} aria-label="About">
          <div>
            <blockquote>“Construction is our specialty, but ministry is our calling.”</blockquote>
            <p>David Roberts, 7:24 Development</p>
            <dl>
              <div>
                <dt>years of combined experience</dt>
                <dd className={css["gold-text"]}>25+</dd>
              </div>
              <div>
                <dt>projects finished</dt>
                <dd className={css["gold-text"]}>40</dd>
              </div>
            </dl>
          </div>
          <DeepPhoto
            className={css.portrait}
            src="/724/photos/david.webp"
            alt="David Roberts, owner of 7:24 Development, in a company cap and polo"
            sizes="(max-width: 820px) 90vw, 36vw"
          />
        </section>

        <section id="contact" className={css.contact} aria-label="Contact">
          <NightRise />
          <div className={css.reach}>
            <a className={css.phone} href={PHONE_HREF}>
              <span className={css["gold-text"]}>{PHONE}</span>
            </a>
            <address>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
              <span>Bullard, Texas</span>
            </address>
          </div>
        </section>
      </main>

      <footer className={css.footer}>
        <ul>
          <li>
            <a href={SITE}>724development.com</a>
          </li>
          {SOCIALS.map(([name, href]) => (
            <li key={name}>
              <a href={href}>{name}</a>
            </li>
          ))}
        </ul>
        <p>
          Concept page by Luke Baber. Not the official 7:24 Development website. Photos and facts from
          724development.com. {MODEL_CREDIT}
        </p>
      </footer>
    </div>
  );
}
