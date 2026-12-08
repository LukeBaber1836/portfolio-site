/**
 * The script for AutomationFlowVisual: three n8n-style workflows build on the page
 * and run, one after another. A run lights each wire gold as a packet crosses it,
 * rings the node it reaches, and leaves an item count on the wire; what the run
 * produces (a receipt, a sheet row, a report) pops in beside it. It drives the
 * scene's DOM directly on a 1000 x 688 stage, so it runs once per mount and the
 * component remounts to loop.
 */

export const STAGE_W = 1000;
export const STAGE_H = 688;

/** Thrown out of every pending wait/tween once the run is cancelled. */
export const STOP = Symbol("stop");

export type Run = { cancelled: boolean };

type Point = [number, number];
type Wire = SVGPathElement & { _lbl?: HTMLSpanElement };

const SVG_NS = "http://www.w3.org/2000/svg";
const NODE = 76; // node box size

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const linear = (t: number) => t;

const outP = (n: HTMLElement): Point => [n.offsetLeft + NODE, n.offsetTop + NODE / 2];
const inP = (n: HTMLElement): Point => [n.offsetLeft, n.offsetTop + NODE / 2];
const curve = ([x1, y1]: Point, [x2, y2]: Point) => {
  const mx = (x1 + x2) / 2;
  return `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
};
/** A grey connection from one node's output to another's input. */
const link = (wf: Element, a: HTMLElement, b: HTMLElement): Wire => {
  const p = document.createElementNS(SVG_NS, "path");
  p.setAttribute("d", curve(outP(a), inP(b)));
  p.setAttribute("class", "w");
  wf.querySelector("svg.wires")!.appendChild(p);
  return p;
};

export async function playAutomationFlows(scene: HTMLElement, onPhase: (phase: number) => void, run: Run) {
  const $ = <T extends Element = HTMLElement>(s: string) => scene.querySelector(s) as T;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...scene.querySelectorAll(s)] as T[];
  const on = (el: Element) => el.classList.add("on");
  const off = (el: Element) => el.classList.remove("on");

  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => setTimeout(() => (run.cancelled ? reject(STOP) : resolve()), ms));
  const tween = (ms: number, fn: (t: number) => void, ease = easeInOut) =>
    new Promise<void>((resolve, reject) => {
      const t0 = performance.now();
      const frame = (now: number) => {
        if (run.cancelled) return reject(STOP);
        const p = Math.min(1, (now - t0) / ms);
        fn(ease(p));
        if (p < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
  const pop = async (els: Element[], gap: number) => {
    for (const el of els) {
      on(el);
      await wait(gap);
    }
  };
  const count = (
    el: Element,
    from: number,
    to: number,
    ms: number,
    fmt = (n: number) => Math.round(n).toLocaleString("en-US"),
  ) => tween(ms, (t) => (el.textContent = fmt(from + (to - from) * t)));
  const typeInto = async (el: Element, text: string, ms = 18) => {
    for (let i = 1; i <= text.length; i++) {
      el.textContent = text.slice(0, i);
      await wait(ms);
    }
  };

  /** A run crossing a wire: it draws gold along it, carrying a packet, then cools. */
  const flow = async (path: Wire, ms = 520) => {
    const svg = path.ownerSVGElement!,
      L = path.getTotalLength();
    const g = document.createElementNS(SVG_NS, "path");
    g.setAttribute("d", path.getAttribute("d")!);
    g.setAttribute("class", "lit");
    g.style.strokeDasharray = `${L}`;
    g.style.strokeDashoffset = `${L}`;
    svg.appendChild(g);
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("r", "4");
    dot.setAttribute("class", "pk");
    svg.appendChild(dot);
    await tween(ms, (t) => {
      g.style.strokeDashoffset = `${L * (1 - t)}`;
      const p = path.getPointAtLength(L * t);
      dot.setAttribute("cx", `${p.x}`);
      dot.setAttribute("cy", `${p.y}`);
    });
    dot.remove();
    setTimeout(() => g.classList.add("cool"), 700);
  };
  /** The n8n-style item count that sits on a wire once data has crossed it. */
  const itemLabel = (wf: Element, path: Wire, text: string) => {
    if (!path._lbl) {
      const m = path.getPointAtLength(path.getTotalLength() / 2),
        d = document.createElement("span");
      d.className = "n-lbl";
      d.style.left = `${m.x}px`;
      d.style.top = `${m.y}px`;
      wf.appendChild(d);
      path._lbl = d;
    }
    const lbl = path._lbl;
    lbl.textContent = text;
    requestAnimationFrame(() => on(lbl));
  };
  const exec = async (n: Element, ms = 520) => {
    n.classList.remove("done", "err");
    n.classList.add("run");
    await wait(ms);
    n.classList.remove("run");
    n.classList.add("done");
  };
  const hop = async (wf: Element, path: Wire, n: Element, text: string, ms = 460, runMs = 480) => {
    await flow(path, ms);
    itemLabel(wf, path, text);
    await exec(n, runMs);
  };
  /** Nodes pop in one by one, then their wires draw across. */
  const build = async (wf: Element, links: [HTMLElement, HTMLElement][]) => {
    on(wf);
    await wait(300);
    await pop([...wf.querySelectorAll(".nd")], 110);
    await wait(150);
    const paths = links.map(([a, b]) => link(wf, a, b));
    await tween(420, (t) =>
      paths.forEach((p) => {
        const L = p.getTotalLength();
        p.style.strokeDasharray = `${L}`;
        p.style.strokeDashoffset = `${L * (1 - t)}`;
      }),
    );
    return paths;
  };

  const [w1, w2, w3] = $$(".wf");
  const q = (wf: Element, c: string) => wf.querySelector<HTMLElement>(`.${c}`)!;

  /* ---------- 1 · a checkout comes in, and comes in again ---------- */
  onPhase(0);
  const st = q(w1, "n-st"),
    sh = q(w1, "n-sh"),
    rs = q(w1, "n-rs"),
    gs = q(w1, "n-gs"),
    ph = q(w1, "n-ph");
  const [pS, pR, pG, pP] = await build(w1, [
    [st, sh],
    [sh, rs],
    [sh, gs],
    [sh, ph],
  ]);
  const leaves: [Wire, HTMLElement][] = [
    [pR, rs],
    [pG, gs],
    [pP, ph],
  ];
  await wait(400);

  const rows = $$(".o-sheet .new"),
    bar = $(".ph-last");
  const order = async (i: number, k: number) => {
    st.classList.add("run");
    on($(".o-pay"));
    await wait(900 * k);
    st.classList.replace("run", "done");
    await hop(w1, pS, sh, "1 item", 460 * k, 500 * k);
    on($(".o-order"));
    await Promise.all(
      leaves.map(async ([p, n], j) => {
        await wait(j * 120 * k);
        await hop(w1, p, n, "1 item", 440 * k, 420 * k);
      }),
    );
    on($(".o-mail"));
    await wait(140 * k);
    on($(".o-sheet"));
    await wait(260 * k);
    on(rows[i]);
    setTimeout(() => rows[i].classList.add("settle"), 1300);
    await wait(140 * k);
    on($(".o-ph"));
    bar.style.height = ["56%", "70%"][i];
    await count($(".ph-n"), 37 + i, 38 + i, 400);
  };
  await order(0, 1);
  await wait(1500);
  // the next one, on its own
  off($(".o-pay"));
  off($(".o-order"));
  await wait(300);
  $(".pay-amt").textContent = "1800";
  $(".pay-who").textContent = '"Avery K."';
  $$(".ord-no").forEach((e) => (e.textContent = "#1044"));
  $(".mail-who").textContent = "Avery";
  off($(".o-mail"));
  await order(1, 0.62);
  await wait(1700);
  w1.classList.add("gone");
  await wait(500);

  /* ---------- 2 · Monday 8:00: pull the week from three APIs, write it up ---------- */
  onPhase(1);
  const cl = q(w2, "n-cl"),
    qs = ["n-q1", "n-q2", "n-q3"].map((c) => q(w2, c)),
    mg = q(w2, "n-mg"),
    ai = q(w2, "n-ai"),
    rp = q(w2, "n-rp");
  const ps2 = await build(w2, [
    ...qs.map((n): [HTMLElement, HTMLElement] => [cl, n]),
    ...qs.map((n): [HTMLElement, HTMLElement] => [n, mg]),
    [mg, ai],
    [ai, rp],
  ]);
  const into = ps2.slice(0, 3),
    outof = ps2.slice(3, 6),
    [pA, pR2] = ps2.slice(6);
  await wait(300);
  await exec(cl, 800);
  const counts = ["212 items", "198 items", "7 rows"];
  await Promise.all(
    qs.map(async (n, i) => {
      await wait(i * 140);
      await flow(into[i], 460);
      itemLabel(w2, into[i], "1 item");
      await exec(n, 900 + i * 180); // a real query takes a beat
      await flow(outof[i], 460);
      itemLabel(w2, outof[i], counts[i]);
    }),
  );
  await exec(mg, 450);
  await hop(w2, pA, ai, "7 items", 460, 1200);
  await hop(w2, pR2, rp, "1 item", 460, 450);
  on($(".o-rep"));
  await wait(250);
  const heights = [46, 52, 40, 61, 72, 100, 88];
  $$(".r-bars i").forEach((b, i) =>
    setTimeout(() => {
      b.style.height = `${heights[i]}%`;
      if (i === 5) b.classList.add("hi");
    }, i * 70),
  );
  await Promise.all([
    count($(".r-rev"), 0, 5180, 900, (n) => "$" + Math.round(n).toLocaleString("en-US")),
    count($(".r-ord"), 0, 212, 900),
    count($(".r-clk"), 0, 1240, 900),
  ]);
  await typeInto($(".r-sum"), "Best week since October. Saturday pour-over orders doubled, mostly from Google.");
  await wait(2200);
  w2.classList.add("gone");
  await wait(500);

  /* ---------- 3 · watched: a nudge for an abandoned cart, a retry when Shopify blips ---------- */
  onPhase(2);
  const p3 = q(w3, "n-p3"),
    wt = q(w3, "n-wt"),
    r3 = q(w3, "n-r3"),
    s3 = q(w3, "n-s3"),
    h3 = q(w3, "n-h3"),
    g3 = q(w3, "n-g3");
  const [a1, a2, b1, b2] = await build(w3, [
    [p3, wt],
    [wt, r3],
    [s3, h3],
    [h3, g3],
  ]);
  await wait(300);
  const cart = async () => {
    await exec(p3, 700);
    await flow(a1, 460);
    itemLabel(w3, a1, "1 item");
    wt.classList.add("run");
    const left = $(".wt-t");
    await tween(1400, (t) => (left.textContent = `${Math.max(0, Math.ceil(60 * (1 - t)))} min left`), linear);
    left.textContent = "1 hour";
    wt.classList.replace("run", "done");
    await hop(w3, a2, r3, "1 item");
    on($(".o-cart"));
  };
  const sync = async () => {
    await wait(1100);
    await exec(s3, 700);
    await flow(b1, 460);
    itemLabel(w3, b1, "1 item");
    h3.classList.add("run");
    await wait(500);
    h3.classList.replace("run", "err");
    const t3 = $(".h3-t");
    await tween(1800, (t) => (t3.textContent = `503 · retry in ${Math.max(1, Math.ceil(30 * (1 - t)))}s`), linear);
    t3.textContent = "Retrying…";
    await exec(h3, 600);
    t3.textContent = "Created #1044";
    on($(".o-alert"));
    await hop(w3, b2, g3, "1 item");
    on($(".o-row"));
  };
  await Promise.all([cart(), sync()]);
  await wait(2800);

  scene.classList.add("out");
  await wait(600);
}

/** The first workflow, built and run once: the still frame for reduced motion. */
export function showFinishedFlow(scene: HTMLElement) {
  const wf = scene.querySelector(".wf1");
  if (!wf) return;
  const n = (c: string) => wf.querySelector<HTMLElement>(`.${c}`)!;
  const sh = n("n-sh");
  link(wf, n("n-st"), sh);
  for (const c of ["n-rs", "n-gs", "n-ph"]) link(wf, sh, n(c));
  wf.classList.add("on");
  wf.querySelectorAll(".nd").forEach((el) => el.classList.add("on", "done"));
  wf.querySelectorAll(".o-mail, .o-sheet, .o-ph, .o-sheet .new").forEach((el) => el.classList.add("on", "settle"));
  const big = wf.querySelector(".ph-n");
  if (big) big.textContent = "39";
  const bar = wf.querySelector<HTMLElement>(".ph-last");
  if (bar) bar.style.height = "70%";
}
