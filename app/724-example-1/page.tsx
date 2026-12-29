import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Libre_Caslon_Display } from "next/font/google";

import { Builds } from "./_components/Builds";
import { Film } from "./_components/Film";
import { HouseOpen } from "./_components/HouseOpen";
import { DeepPhoto } from "./_components/Parallax";
import { EMAIL, MODEL_CREDIT, PHONE, PHONE_HREF, SITE, SOCIALS } from "./content";
import css from "./demo.module.css";

// A concept page for a client pitch. Reached by link only: not in any menu, not indexed.
export const metadata: Metadata = {
  title: "7:24 Development | Quality homes in East Texas",
  description: "7:24 Development builds custom homes in East Texas. Watch one go up, then take the tour.",
  robots: { index: false, follow: false, nocache: true },
  appleWebApp: { title: "7:24 Development" },
};

export const viewport: Viewport = { themeColor: "#0a0c18" };

const caslon = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--font-caslon" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });

export default function Page() {
  return (
    <div className={`${caslon.variable} ${hanken.variable} ${css.page}`}>
      <header className={css.bar}>
        <a href="#top" className={css.logo} aria-label="7:24 Development, back to the top">
          <span />
        </a>
        <nav aria-label="Page">
          <a href="#homes">Homes</a>
          <a href="#about">About</a>
        </nav>
        <a className={css.button} href={PHONE_HREF}>
          {PHONE}
        </a>
      </header>

      <main>
        <Film />

        <Builds />

        <section id="about" className={css.about} aria-label="About">
          <div>
            <blockquote>“Construction is our specialty, but ministry is our calling.”</blockquote>
            <p>David Roberts, owner</p>
            <dl>
              <div>
                <dt>years of combined experience</dt>
                <dd>25+</dd>
              </div>
              <div>
                <dt>projects finished</dt>
                <dd>40</dd>
              </div>
            </dl>
            <p className={css.name}>
              The name comes from Matthew 7:24, where a wise man builds his house on the rock.
            </p>
          </div>
          <DeepPhoto
            className={css.portrait}
            src="/724/photos/david.webp"
            alt="David Roberts, owner of 7:24 Development, in a company cap and polo"
            sizes="(max-width: 820px) 90vw, 36vw"
          />
        </section>

        <HouseOpen>
          <div className={css.reach}>
            <p>Call David</p>
            <a className={css.phone} href={PHONE_HREF}>
              {PHONE}
            </a>
            <address>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
              <span>Bullard, Texas</span>
            </address>
          </div>
        </HouseOpen>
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
