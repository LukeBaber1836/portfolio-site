"use client";

import { Inter } from "next/font/google";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import styles from "./AutomationFlowVisual.module.css";
import { playAutomationFlows, showFinishedFlow, STAGE_W, STOP } from "./automation-flow-timeline";

const inter = Inter({ subsets: ["latin"], variable: "--font-afv-inter" });

/**
 * Automation, shown running: n8n-style workflows sit on the page and fire node by
 * node. A Stripe checkout fans out to Shopify, Resend, Sheets and PostHog; a Monday
 * report queries Stripe, Shopify and Search Console and has Claude write it up; an
 * abandoned cart gets a nudge while a failed Shopify call is retried, not lost.
 * `onPhase` reports which of the three points (triggered, connected, watched) is on
 * screen. Plays only while `active`; with reduced motion it shows the first workflow, run.
 */
export function AutomationFlowVisual({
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
      showFinishedFlow(scene);
      return;
    }
    if (!active) return;
    const run = { cancelled: false };
    playAutomationFlows(scene, (p) => onPhaseRef.current(p), run).then(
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
      aria-label="Automated workflows running: a Stripe order updates Shopify, sends a receipt, logs a sheet row and a PostHog event; a Monday report pulls Stripe, Shopify and Google data and emails a summary; a failed Shopify call is retried and reported."
      className={cn(styles.root, inter.variable)}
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

const LOGO = (name: string) => `/images/services/automation/${name}.svg`;

/** A tool's mark. Plain <img> so each SVG keeps its own gradients. */
function Logo({ name, className }: { name: string; className?: string }) {
  return <img src={LOGO(name)} alt="" className={className} />;
}

/** A workflow node at (left, top) on the stage, with its name and operation under it. */
function Node({
  c,
  at: [left, top],
  trigger,
  label,
  op,
  opClass,
  children,
}: {
  c: string;
  at: [number, number];
  trigger?: boolean;
  label: string;
  op: string;
  opClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("nd", c, trigger && "trig")} style={{ left, top }}>
      <div className="box">{children}</div>
      <p>
        {label}
        <small className={opClass}>{op}</small>
      </p>
    </div>
  );
}

function WfName({ name, note, top }: { name: string; note: string; top?: number }) {
  return (
    <p className="wf-name" style={top ? { top } : undefined}>
      <Logo name="n8n" />
      <b>{name}</b>
      <span>{note}</span>
    </p>
  );
}

const CLOCK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </svg>
);
const MERGE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="18" cy="18" r="3" />
    <circle cx="6" cy="6" r="3" />
    <path d="M6 21V9a9 9 0 0 0 9 9" />
  </svg>
);
const HOURGLASS = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2" />
  </svg>
);

function Scene({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="scene">
      {/* 1 · New order: a Stripe checkout fans out to Shopify, Resend, Sheets and PostHog */}
      <div className="wf wf1">
        <WfName name="New order" note="runs on every checkout" />
        <svg className="wires" />
        <Node c="n-st" at={[60, 300]} trigger label="Stripe Trigger" op="checkout.session.completed">
          <Logo name="stripe" />
        </Node>
        <Node c="n-sh" at={[290, 300]} label="Shopify" op="Create order">
          <Logo name="shopify" />
        </Node>
        <Node c="n-rs" at={[520, 150]} label="Resend" op="Send receipt">
          <Logo name="resend-dark" />
        </Node>
        <Node c="n-gs" at={[520, 300]} label="Google Sheets" op="Append row">
          <Logo name="sheets" />
        </Node>
        <Node c="n-ph" at={[520, 450]} label="PostHog" op="Capture purchase">
          <Logo name="posthog" className="wide" />
        </Node>

        <div className="o code o-pay" style={{ left: 36, top: 112 }}>
          <span className="c">{"// POST /webhooks/stripe"}</span>
          {"\n{ "}
          <span className="k">&quot;type&quot;</span>: <span className="s">&quot;checkout.session.completed&quot;</span>
          ,{"\n  "}
          <span className="k">&quot;amount_total&quot;</span>: <span className="n pay-amt">2450</span>,{"\n  "}
          <span className="k">&quot;customer&quot;</span>: <span className="s pay-who">&quot;Jordan P.&quot;</span>
          {" }"}
        </div>
        <div className="o chip o-order" style={{ left: 252, top: 252 }}>
          Order <i className="ord-no">#1043</i> created
        </div>

        <div className="o mail o-mail" style={{ left: 640, top: 62 }}>
          <div className="mh">
            <Logo name="resend-dark" />
            <b>Fieldstone Coffee</b>
            <small>now</small>
          </div>
          <h5>
            Your order <span className="ord-no">#1043</span> is in
          </h5>
          <p>
            Thanks, <span className="mail-who">Jordan</span>. Your pour-over kit is ready for pickup at 8:15.
          </p>
        </div>
        <div className="o sheet o-sheet" style={{ left: 640, top: 244 }}>
          <div className="sh">
            <Logo name="sheets" />
            Fieldstone · Orders
          </div>
          {[
            ["", "Date", "Customer", "Total", "hd"],
            ["41", "Mar 14", "Sam R.", "$9.00", ""],
            ["42", "Mar 14", "Lena O.", "$16.00", ""],
            ["43", "Mar 14", "Jordan P.", "$24.50", "new"],
            ["44", "Mar 14", "Avery K.", "$18.00", "new"],
          ].map(([n, d, who, total, k]) => (
            <div key={n || "hd"} className={cn("rw", k)}>
              <span>{n}</span>
              <span>{d}</span>
              <span>{who}</span>
              <span>{total}</span>
            </div>
          ))}
        </div>
        <div className="o ph-card o-ph" style={{ left: 640, top: 450 }}>
          <div className="mh">
            <Logo name="posthog" />
            Purchases today<small>purchase</small>
          </div>
          <div className="big ph-n">37</div>
          <div className="bars">
            {[30, 52, 44, 70, 58, 80].map((h, i) => (
              <i key={i} style={{ height: `${h}%` }} />
            ))}
            <i className="ph-last" style={{ height: "40%" }} />
          </div>
        </div>
      </div>

      {/* 2 · Monday report: query Stripe, Shopify and Google, merge, summarise, email */}
      <div className="wf wf2">
        <WfName name="Monday report" note="every Monday, 8:00" />
        <svg className="wires" />
        <Node c="n-cl" at={[40, 300]} trigger label="Schedule" op="Mon 08:00">
          {CLOCK}
        </Node>
        <Node c="n-q1" at={[220, 130]} label="Stripe" op="GET /v1/charges">
          <Logo name="stripe" />
        </Node>
        <Node c="n-q2" at={[220, 300]} label="Shopify" op="GET /orders.json">
          <Logo name="shopify" />
        </Node>
        <Node c="n-q3" at={[220, 470]} label="Search Console" op="searchAnalytics.query">
          <Logo name="google" className="g" />
        </Node>
        <Node c="n-mg" at={[410, 300]} label="Merge" op="by date">
          {MERGE}
        </Node>
        <Node c="n-ai" at={[580, 300]} label="Claude" op="Write summary">
          <Logo name="claude" />
        </Node>
        <Node c="n-rp" at={[750, 300]} label="Resend" op="Email report">
          <Logo name="resend-dark" />
        </Node>

        <div className="o mail report o-rep" style={{ left: 618, top: 434 }}>
          <div className="mh">
            <Logo name="resend-dark" />
            <b>Your week at Fieldstone</b>
            <small>Mon 8:00</small>
          </div>
          <div className="stats">
            <div>
              Revenue<b className="r-rev">$0</b>
              <em>▲ 12%</em>
            </div>
            <div>
              Orders<b className="r-ord">0</b>
              <em>▲ 8%</em>
            </div>
            <div>
              Search clicks<b className="r-clk">0</b>
              <em>▲ 21%</em>
            </div>
          </div>
          <div className="bars r-bars">
            {Array.from({ length: 7 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <div className="days">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <p className="sum r-sum" />
        </div>
      </div>

      {/* 3 · Durable: an abandoned cart gets a nudge; a Shopify outage is retried, not lost */}
      <div className="wf wf3">
        <WfName name="Abandoned cart" note="from PostHog" />
        <WfName name="Order sync" note="retries on failure" top={376} />
        <svg className="wires" />
        <Node c="n-p3" at={[60, 110]} trigger label="PostHog Trigger" op="checkout abandoned">
          <Logo name="posthog" className="wide" />
        </Node>
        <Node c="n-wt" at={[300, 110]} label="Wait" op="1 hour" opClass="wt-t">
          {HOURGLASS}
        </Node>
        <Node c="n-r3" at={[540, 110]} label="Resend" op="Cart reminder">
          <Logo name="resend-dark" />
        </Node>
        <div className="o mail o-cart" style={{ left: 650, top: 92 }}>
          <div className="mh">
            <Logo name="resend-dark" />
            <b>Fieldstone Coffee</b>
            <small>now</small>
          </div>
          <h5>Still thinking it over?</h5>
          <p>Your House Blend is saved in your cart. Pickup tomorrow from 7 AM.</p>
        </div>

        <Node c="n-s3" at={[60, 440]} trigger label="Stripe Trigger" op="charge.succeeded">
          <Logo name="stripe" />
        </Node>
        <Node c="n-h3" at={[300, 440]} label="Shopify" op="Create order" opClass="h3-t">
          <Logo name="shopify" />
        </Node>
        <Node c="n-g3" at={[540, 440]} label="Google Sheets" op="Append row">
          <Logo name="sheets" />
        </Node>
        <div className="o mail alert o-alert" style={{ left: 650, top: 290 }}>
          <div className="mh">
            <Logo name="gmail" />
            <b>To Luke</b>
            <small>now</small>
          </div>
          <h5>Shopify was down for 31 seconds</h5>
          <p>1 order was retried and went through. Nothing was lost.</p>
        </div>
        <div className="o chip o-row" style={{ left: 648, top: 466 }}>
          Row <i>45</i> added · order <i>#1044</i>
        </div>
      </div>
    </div>
  );
}
