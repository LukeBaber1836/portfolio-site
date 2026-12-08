"use client";

import { Fraunces, Inter } from "next/font/google";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import styles from "./WebsiteBuildVisual.module.css";
import { playWebsiteBuild, showFinishedSite, STAGE_W, STOP } from "./website-build-timeline";

// The demo client's own type, so the rebrand visibly changes the fonts too.
const inter = Inter({ subsets: ["latin"], variable: "--font-wbv-inter" });
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-wbv-fraunces",
});

const HERO = "/images/services/fieldstone-hero.webp";

/**
 * Websites, shown being made: a cursor builds a demo coffee-shop site on the page
 * while the owner's cursor asks for changes; it gets plugged into Square and
 * Google Calendar, then turns up on Google and in ChatGPT. `onPhase` reports which
 * of the three selling points (brand, workflows, search) is on screen.
 * Plays only while `active`; with reduced motion it shows the finished site.
 */
export function WebsiteBuildVisual({
  active,
  reduced,
  onPhase,
}: {
  active: boolean;
  reduced: boolean;
  onPhase: (phase: number) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const onPhaseRef = useRef(onPhase);
  const [scale, setScale] = useState<number | null>(null);
  const [loop, setLoop] = useState(0);

  useEffect(() => {
    onPhaseRef.current = onPhase;
  }, [onPhase]);

  // Fit the fixed-size stage to the column.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver(() => setScale(root.clientWidth / STAGE_W));
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  // One pass per mount of the scene; finishing a pass remounts it for the next.
  const ready = scale !== null;
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !ready) return;
    if (reduced) {
      showFinishedSite(scene);
      return;
    }
    if (!active) return;
    const run = { cancelled: false };
    playWebsiteBuild(scene, (p) => onPhaseRef.current(p), run).then(
      () => !run.cancelled && setLoop((n) => n + 1),
      (e) => e !== STOP && console.error(e),
    );
    return () => {
      run.cancelled = true;
    };
  }, [active, reduced, loop, ready]);

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label="A coffee shop's website being designed live, connected to Square and Google Calendar, then showing up on Google and in ChatGPT."
      className={cn(styles.root, inter.variable, fraunces.variable)}
    >
      <div
        className={styles.stage}
        style={{
          transform: `scale(${scale ?? 0})`,
          visibility: ready ? undefined : "hidden",
        }}
      >
        {/* Remounting resets every class and style the script set. Pausing restarts the pass. */}
        <Scene key={`${loop}-${active}`} ref={sceneRef} />
      </div>
    </div>
  );
}

const MARK = (
  <svg viewBox="0 0 20 20" aria-hidden>
    <ellipse
      cx="10"
      cy="10"
      rx="5"
      ry="7.4"
      transform="rotate(35 10 10)"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    <path
      d="M6.4 14.4c2.6-1.8 4.6-7.2 7.2-8.8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

const MENU = [
  {
    title: "Espresso bar",
    items: [
      ["Flat white", "4.50", "Double ristretto, silky whole milk"],
      ["Cortado", "4.00", "Equal parts espresso and milk"],
      ["Honey oat latte", "5.25", "East Texas wildflower honey"],
    ],
  },
  {
    title: "Pour-over",
    items: [
      ["Ethiopia Guji", "6.00", "Peach, jasmine, black tea"],
      ["Colombia Huila", "5.50", "Red apple, panela, cocoa"],
      ["House blend, 12 oz", "16.00", "Chocolate, toasted pecan"],
    ],
  },
];

/* Copy, thumbs up, thumbs down, read aloud, retry: ChatGPT's row under a reply. */
const CHAT_ACTIONS = [
  "M6 8a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM4 12V5a1 1 0 0 1 1-1h7",
  "M6 9v7H4V9zM6 9l3-5c1.2 0 2 .8 1.8 2L10.5 8H15a1.5 1.5 0 0 1 1.5 1.8l-1 5A1.5 1.5 0 0 1 14 16H6",
  "M6 11V4H4v7zM6 11l3 5c1.2 0 2-.8 1.8-2l-.3-2H15a1.5 1.5 0 0 0 1.5-1.8l-1-5A1.5 1.5 0 0 0 14 4H6",
  "M4 8v4h3l4 3V5L7 8zM14 7.5a3.5 3.5 0 0 1 0 5",
  "M15.5 10a5.5 5.5 0 1 1-1.6-3.9M15.5 4v3h-3",
];

/* The stage's contents. Static markup: the timeline animates it in place. */
function Scene({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="scene">
      {/* the client's site, in a browser */}
      <div className="browser">
        <div className="bbar">
          <i />
          <i />
          <i />
          <span className="url">
            <svg width="9" height="10" viewBox="0 0 9 10" aria-hidden>
              <rect x=".5" y="4" width="8" height="5.5" rx="1.2" fill="currentColor" />
              <path d="M2.3 4V3a2.2 2.2 0 0 1 4.4 0v1" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            fieldstonecoffee.com
          </span>
        </div>
        <div className="vp">
          <div className="sw">
            <div className="site">
              <header className="s-head bx">
                <nav className="s-nav">
                  <span className="pp">Menu</span>
                  <span className="pp">Beans</span>
                  <span className="s-cat pp">Catering</span>
                </nav>
                <div className="s-logo">
                  <span className="s-mark pp">{MARK}</span>
                  <span className="s-name pp">Fieldstone</span>
                </div>
                <div className="s-right">
                  <span className="pp">Visit</span>
                  <span className="s-btn s-order pp">Order ahead</span>
                </div>
              </header>
              <div className="s-scroll">
                <div className="s-page">
                  <section className="s-hero">
                    <div className="s-photo">
                      <img src={HERO} alt="" />
                    </div>
                    <div className="s-shade" />
                    <div className="s-copy">
                      <h3 className="s-h1" />
                      <p className="s-sub bx">Single-origin beans, roasted on Broadway and poured to order.</p>
                      <div className="s-ctas">
                        <span className="s-btn pp">Order ahead</span>
                        <span className="s-link pp">See the menu</span>
                      </div>
                    </div>
                  </section>
                  <section className="s-menu">
                    <div className="s-menu-in">
                      <div className="s-mh">
                        <h4 className="bx">
                          Poured <em>to order</em>
                        </h4>
                        <p className="s-msub bx">Beans roasted every Monday. Milk from Mill Creek Dairy.</p>
                      </div>
                      <div className="s-cols">
                        {MENU.map((col) => (
                          <div key={col.title}>
                            <p className="s-ch bx">{col.title}</p>
                            {col.items.map(([name, price, note]) => (
                              <div key={name} className="s-it bx">
                                <div className="s-row">
                                  <b>{name}</b>
                                  <i />
                                  <span>{price}</span>
                                </div>
                                <small>{note}</small>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* the owner's photo */}
      <div className="ph">
        <img src={HERO} alt="" />
        <p>shop-photo.jpg</p>
      </div>

      {/* the tools it plugs into */}
      <div className="ac ac-square" style={{ top: 150 }}>
        <div className="ac-h">
          <span className="g sq" />
          <b>Square</b>
          <small>Orders</small>
        </div>
        <div className="tk">
          <div className="tk-h">
            <b>#0412 · Pickup 8:15am</b>
            <small>Jordan P. · via website</small>
          </div>
          <div className="tk-r">
            <span>2 × Flat white</span>
            <span>$9.00</span>
          </div>
          <div className="tk-r">
            <span>1 × House blend, 12 oz</span>
            <span>$16.00</span>
          </div>
          <div className="tk-r tot">
            <span>Total</span>
            <span>$25.00</span>
          </div>
        </div>
      </div>
      <div className="ac ac-cal" style={{ top: 392 }}>
        <div className="ac-h">
          <GoogleCalendarLogo />
          <b>Google Calendar</b>
          <small>Fri, Mar 14</small>
        </div>
        <div className="calgrid">
          <div className="hr">8 AM</div>
          <div className="hr">9 AM</div>
          <div className="hr">10 AM</div>
          <div className="ev">
            <b>Catering · 20 people</b>
            <small>9:00 – 10:30am · Pinewood Dental</small>
          </div>
        </div>
      </div>

      {/* found on Google */}
      <div className="gg">
        <div className="gq">
          <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden>
            <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="gqt" />
        </div>
        <div className="gres">
          <div className="gsite">
            <span className="gfav">{MARK}</span>
            <div>
              <b>Fieldstone Coffee</b>
              <small>https://fieldstonecoffee.com</small>
            </div>
          </div>
          <span className="gt">Fieldstone Coffee | Small-Batch Roaster in Tyler, TX</span>
          <p className="gs">
            Single-origin beans roasted on Broadway and poured to order. Order ahead for pickup, or book catering.
          </p>
          <p className="gr">
            <span>★★★★★</span> Rating: 4.9 · 212 reviews
          </p>
        </div>
      </div>

      {/* recommended in ChatGPT */}
      <div className="cg">
        <div className="cg-top">
          ChatGPT
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path
              d="m4 6 4 4 4-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="cg-body">
          <div className="cg-user">
            <span>Where&apos;s the best pour-over in Tyler, TX?</span>
          </div>
          <div className="cg-ans">
            <p className="cg-t" />
            <div className="cg-place">
              <img src={HERO} alt="" />
              <div>
                <b>Fieldstone Coffee</b>
                <small>4.9 ★ (212) · Coffee shop</small>
                <small>214 Broadway Ave · Open until 6 PM</small>
              </div>
            </div>
            <div className="cg-acts">
              {CHAT_ACTIONS.map((d) => (
                <svg
                  key={d}
                  width="17"
                  height="17"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d={d} />
                </svg>
              ))}
            </div>
          </div>
        </div>
        <div className="cg-comp">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
            <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <span className="cg-in">Ask anything</span>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden>
            <rect x="7" y="2.5" width="6" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <span className="cg-go">
            <svg className="wave" width="18" height="18" viewBox="0 0 20 20" aria-hidden>
              <path
                d="M4 8v4M7.3 5v10M10.6 7v6M13.9 4v12M17 8v4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            <svg className="up" width="18" height="18" viewBox="0 0 20 20" aria-hidden>
              <path
                d="M10 16V4M5 9l5-5 5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>
      </div>

      {/* editing marks, wires and the cast */}
      <div className="sel">
        <i />
        <i />
        <i />
        <i />
        <span className="dimn" />
      </div>
      <div className="fchip">
        <s>Inter</s>
        <em>Fraunces</em>
      </div>
      <div className="loupe">
        <span />
      </div>
      <svg className="wires" viewBox="0 0 1000 688" aria-hidden />
      <div className="top" />
    </div>
  );
}

/** The Google Calendar app icon (2020), as Google ships it. */
function GoogleCalendarLogo() {
  return (
    <svg className="g gcal" viewBox="0 0 200 200" aria-hidden>
      <g transform="translate(3.75 3.75)">
        <path
          fill="#FFFFFF"
          d="M148.882,43.618l-47.368-5.263l-57.895,5.263L38.355,96.25l5.263,52.632l52.632,6.579l52.632-6.579 l5.263-53.947L148.882,43.618z"
        />
        <path
          fill="#1A73E8"
          d="M65.211,125.276c-3.934-2.658-6.658-6.539-8.145-11.671l9.132-3.763c0.829,3.158,2.276,5.605,4.342,7.342 c2.053,1.737,4.553,2.592,7.474,2.592c2.987,0,5.553-0.908,7.697-2.724s3.224-4.132,3.224-6.934c0-2.868-1.132-5.211-3.395-7.026 s-5.105-2.724-8.5-2.724h-5.276v-9.039H76.5c2.921,0,5.382-0.789,7.382-2.368c2-1.579,3-3.737,3-6.487 c0-2.447-0.895-4.395-2.684-5.855s-4.053-2.197-6.803-2.197c-2.684,0-4.816,0.711-6.395,2.145s-2.724,3.197-3.447,5.276 l-9.039-3.763c1.197-3.395,3.395-6.395,6.618-8.987c3.224-2.592,7.342-3.895,12.342-3.895c3.697,0,7.026,0.711,9.974,2.145 c2.947,1.434,5.263,3.421,6.934,5.947c1.671,2.539,2.5,5.382,2.5,8.539c0,3.224-0.776,5.947-2.329,8.184 c-1.553,2.237-3.461,3.947-5.724,5.145v0.539c2.987,1.25,5.421,3.158,7.342,5.724c1.908,2.566,2.868,5.632,2.868,9.211 s-0.908,6.776-2.724,9.579c-1.816,2.803-4.329,5.013-7.513,6.618c-3.197,1.605-6.789,2.421-10.776,2.421 C73.408,129.263,69.145,127.934,65.211,125.276z"
        />
        <path
          fill="#1A73E8"
          d="M121.25,79.961l-9.974,7.25l-5.013-7.605l17.987-12.974h6.895v61.197h-9.895L121.25,79.961z"
        />
        <path
          fill="#EA4335"
          d="M148.882,196.25l47.368-47.368l-23.684-10.526l-23.684,10.526l-10.526,23.684L148.882,196.25z"
        />
        <path fill="#34A853" d="M33.092,172.566l10.526,23.684h105.263v-47.368H43.618L33.092,172.566z" />
        <path
          fill="#4285F4"
          d="M12.039-3.75C3.316-3.75-3.75,3.316-3.75,12.039v136.842l23.684,10.526l23.684-10.526V43.618h105.263 l10.526-23.684L148.882-3.75H12.039z"
        />
        <path fill="#188038" d="M-3.75,148.882v31.579c0,8.724,7.066,15.789,15.789,15.789h31.579v-47.368H-3.75z" />
        <path fill="#FBBC04" d="M148.882,43.618v105.263h47.368V43.618l-23.684-10.526L148.882,43.618z" />
        <path fill="#1967D2" d="M196.25,43.618V12.039c0-8.724-7.066-15.789-15.789-15.789h-31.579v47.368H196.25z" />
      </g>
    </svg>
  );
}
