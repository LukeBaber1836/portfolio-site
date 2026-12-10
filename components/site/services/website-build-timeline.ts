/**
 * The script for WebsiteBuildVisual: Luke (gold cursor) builds a client's site on
 * the page itself while Maya (the owner, green cursor) asks for changes; then the
 * site gets wired into Square and Google Calendar, and turns up on Google and in
 * ChatGPT. Every pointer move, click and keystroke follows human-motion.ts, and a
 * hand at rest drifts. It drives the scene's DOM directly (class toggles, inline
 * styles) on a 1000 x 688 stage, so it runs once per mount and the component
 * remounts to loop.
 */
import { clickTiming, drift, keyGap, planMove, type MoveOpts, type Pt } from "./human-motion";

export const STAGE_W = 1000;
export const STAGE_H = 688;

/** Thrown out of every pending wait/tween once the run is cancelled. */
export const STOP = Symbol("stop");

export type Run = { cancelled: boolean };

const SVG_NS = "http://www.w3.org/2000/svg";
const K = 860 / 880; // the client site's scale inside the browser frame
const PX = 1440 / 880 / K; // selection labels read in 1440-wide design pixels

const PEOPLE = {
  luke: { name: "Luke", c: "#f3d076", tb: "#fbefc8", tt: "#7a5a12" },
  maya: { name: "Maya · Fieldstone", c: "#34c38f", tb: "#d3f5e4", tt: "#16734d" },
} as const;

/** A pointer; at rest (`busy` 0, not pressed) it drifts around where it last stopped (`home`). */
type Cursor = {
  el: HTMLDivElement;
  x: number;
  y: number;
  c: string;
  busy: number;
  home: Pt;
  since: number;
  wander: (ms: number) => Pt;
};
type Point = Pt;
type Box = { x: number; y: number; w: number; h: number };

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const LIN = (t: number) => t;

export async function playWebsiteBuild(scene: HTMLElement, onPhase: (phase: number) => void, run: Run) {
  const $ = <T extends Element = HTMLElement>(s: string) => scene.querySelector(s) as T;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...scene.querySelectorAll(s)] as T[];
  const on = (el: Element) => el.classList.add("on");
  const top = $(".top");
  top.replaceChildren(); // a fresh cast, even if an earlier run was cut short

  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => setTimeout(() => (run.cancelled ? reject(STOP) : resolve()), ms));
  const tween = (ms: number, fn: (t: number) => void, ease = easeInOut) =>
    new Promise<void>((resolve, reject) => {
      const t0 = performance.now();
      const frame = (now: number) => {
        if (run.cancelled) return reject(STOP);
        const p = ms > 0 ? Math.min(1, (now - t0) / ms) : 1;
        fn(ease(p));
        if (p < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });

  /** Bring elements on one by one, `gap` ms apart. */
  const pop = async (els: Element[], gap: number) => {
    for (const el of els) {
      on(el);
      await wait(gap);
    }
  };

  /** An element's box in stage pixels, whatever the stage is scaled to. */
  const rectOf = (el: Element): Box => {
    const r = el.getBoundingClientRect(),
      s = scene.getBoundingClientRect(),
      k = s.width / STAGE_W;
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  };
  const pos = (el: Element, fx = 0.5, fy = 0.5): Point => {
    const r = rectOf(el);
    return [r.x + r.w * fx, r.y + r.h * fy];
  };

  /* ---- cursors ---- */
  const setXY = (cur: Cursor, x: number, y: number) => {
    cur.x = x;
    cur.y = y;
    cur.el.style.transform = `translate(${x}px,${y}px)`;
    cur.el.classList.toggle("fx", x > 760); // keep the tag on stage near the edges
    cur.el.classList.toggle("fy", y > 620);
  };
  const cast: Cursor[] = [];
  const cursor = (who: keyof typeof PEOPLE, x: number, y: number): Cursor => {
    const p = PEOPLE[who],
      el = document.createElement("div");
    el.className = "cur away";
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = `--c:${p.c};--tb:${p.tb};--tt:${p.tt}`;
    el.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 2.5 21 9.6 13.2 12.4 10 20.6Z" fill="${p.c}" stroke="rgba(0,0,0,.35)" stroke-width="1" stroke-linejoin="round"/></svg><div class="tag"><b>${p.name}</b><span class="msg"><span></span></span></div>`;
    top.appendChild(el);
    const cur: Cursor = { el, x, y, c: p.c, busy: 0, home: [x, y], since: performance.now(), wander: drift() };
    setXY(cur, x, y);
    cast.push(cur);
    return cur;
  };
  const show = (cur: Cursor, visible = true) => cur.el.classList.toggle("away", !visible);
  const press = (cur: Cursor, down: boolean) => cur.el.classList.toggle("down", down);
  /** Put a pointer somewhere outright (off stage, or where a drag left it): it rests there. */
  const place = (cur: Cursor, x: number, y: number) => {
    setXY(cur, x, y);
    cur.home = [x, y];
    cur.since = performance.now();
    cur.wander = drift();
  };
  /** A hand at rest is never quite still; a held button (or a held photo) keeps it still. */
  let idleRaf = 0;
  const idle = (now: number) => {
    if (run.cancelled) return;
    for (const c of cast)
      if (!c.busy && !c.el.classList.contains("down")) {
        const [dx, dy] = c.wander(now - c.since);
        setXY(c, c.home[0] + dx, c.home[1] + dy);
      }
    idleRaf = requestAnimationFrame(idle);
  };
  /** Hold the pointer to whatever `fn` does with it, then let it rest where it ends up. */
  const holding = async (cur: Cursor, fn: () => Promise<void>) => {
    cur.busy++;
    try {
      await fn();
    } finally {
      cur.busy--;
      place(cur, cur.x, cur.y);
    }
  };
  /** One reach to `to` at a person's pace (human-motion.ts); `carry` moves anything held with the pointer. */
  const move = (cur: Cursor, to: Point, o: MoveOpts = {}, carry?: (x: number, y: number) => void) =>
    holding(cur, () => {
      const plan = planMove([cur.x, cur.y], to, o);
      return tween(
        plan.ms,
        (t) => {
          const [x, y] = plan.at(t * plan.ms);
          setXY(cur, x, y);
          carry?.(x, y);
        },
        LIN,
      );
    });
  /** Settle on the target, press, release. */
  const click = (cur: Cursor) =>
    holding(cur, async () => {
      const c = clickTiming();
      await wait(c.settle);
      press(cur, true);
      const r = document.createElement("span");
      r.className = "rip";
      r.style.cssText = `left:${cur.x}px;top:${cur.y}px;--c:${cur.c}`;
      top.appendChild(r);
      setTimeout(() => r.remove(), 600);
      await wait(c.hold);
      press(cur, false);
      await wait(c.after);
    });
  /** Settle, press and hold on what's under the pointer, do `fn` with it held, let go. */
  const drag = (cur: Cursor, fn: () => Promise<void>) =>
    holding(cur, async () => {
      const c = clickTiming();
      await wait(c.settle);
      press(cur, true);
      await wait(c.hold * 0.6);
      await fn();
      await wait(c.hold * 0.5);
      press(cur, false);
      await wait(c.after);
    });
  /** Swap what the bubble holds, easing its width so it grows (or shrinks) to fit. */
  const fill = async (cur: Cursor, html: string) => {
    const tag = cur.el.querySelector<HTMLElement>(".tag")!,
      line = cur.el.querySelector(".msg span")!;
    const w0 = tag.offsetWidth;
    line.innerHTML = html;
    const w1 = tag.offsetWidth;
    if (w0 === w1) return;
    tag.style.width = `${w0}px`;
    void tag.offsetWidth;
    tag.style.transition = "width .28s cubic-bezier(.2,.9,.3,1)";
    tag.style.width = `${w1}px`;
    await wait(300);
    tag.style.width = tag.style.transition = "";
  };
  /** Typing dots first, then the message, the way a chat shows someone writing. */
  const say = async (cur: Cursor, text: string) => {
    const talking = cur.el.classList.contains("talk");
    if (!talking) cur.el.querySelector(".msg span")!.innerHTML = ""; // no flash of the last line
    cur.el.classList.add("talk");
    await fill(cur, `<span class="dots"><i></i><i></i><i></i></span>`);
    await wait(talking ? 800 : 1000);
    await fill(cur, text.replace(/&/g, "&amp;").replace(/</g, "&lt;"));
  };
  const hush = (cur: Cursor) => cur.el.classList.remove("talk");

  /** Keys at a quick typist's uneven rhythm: a beat to start, bursts inside words, a pause after each. */
  const type = async (el: Element, text: string, pace = 0.4) => {
    el.classList.add("typing");
    for (let i = 0; i < text.length; i++) {
      await wait(keyGap(i) * pace * (text[i - 1] === " " ? 1.7 : 1));
      el.textContent = text.slice(0, i + 1);
    }
    el.classList.remove("typing");
  };
  /** Stream words in like a chat reply; <strong> runs arrive as one token. */
  const stream = async (el: Element, html: string, ms: number) => {
    const words = html.match(/<strong>.*?<\/strong>|\S+/g) ?? [];
    for (let i = 0; i < words.length; i++) {
      el.innerHTML = words.slice(0, i + 1).join(" ");
      await wait(ms);
    }
  };
  /** A gold wire that draws itself from a to b, then carries a pulse along it. */
  const wire = async ([x1, y1]: Point, [x2, y2]: Point) => {
    const svg = $<SVGSVGElement>(".wires"),
      path = document.createElementNS(SVG_NS, "path");
    const mx = x1 + (x2 - x1) * 0.5;
    const d = `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
    path.setAttribute("d", d);
    svg.appendChild(path);
    const len = path.getTotalLength();
    path.style.strokeDasharray = String(len);
    path.style.strokeDashoffset = String(len);
    await tween(560, (t) => (path.style.strokeDashoffset = String(len * (1 - t))));
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("r", "3.2");
    const motion = document.createElementNS(SVG_NS, "animateMotion");
    motion.setAttribute("dur", "1.4s");
    motion.setAttribute("repeatCount", "indefinite");
    motion.setAttribute("path", d);
    dot.appendChild(motion);
    svg.appendChild(dot);
  };

  /* ---- selection box, eyedropper ---- */
  const sel = $(".sel");
  const showSel = (r: Box, dims = true) => {
    sel.classList.toggle("nodim", !dims);
    Object.assign(sel.style, {
      left: `${r.x}px`,
      top: `${r.y}px`,
      width: `${r.w}px`,
      height: `${r.h}px`,
      opacity: "1",
    });
    sel.querySelector(".dimn")!.textContent = `${Math.round(r.w * PX)} × ${Math.round(r.h * PX)}`;
  };
  const hideSel = () => (sel.style.opacity = "0");
  /** Drag out a box over `el`, the way you'd draw a frame in a design tool; it snaps to the element. */
  const drawBox = async (cur: Cursor, el: Element) => {
    const r = rectOf(el);
    await move(cur, [r.x, r.y], { precise: true });
    await drag(cur, async () => {
      await move(cur, [r.x + r.w, r.y + r.h], { drag: true }, (x, y) =>
        showSel({ x: Math.min(r.x, x), y: Math.min(r.y, y), w: Math.abs(x - r.x), h: Math.abs(y - r.y) }),
      );
      showSel(r);
    });
  };
  /** Pick a colour: the hand holds still on the pixel while the loupe shows it. */
  const eyedrop = (cur: Cursor, color: string) =>
    holding(cur, async () => {
      const l = $(".loupe");
      l.style.background = color;
      l.querySelector("span")!.textContent = color.toUpperCase();
      l.style.left = `${cur.x}px`;
      l.style.top = `${cur.y}px`;
      on(l);
      await wait(550);
      await click(cur);
      await wait(120);
      l.classList.remove("on");
    });

  /* =============================== the script =============================== */
  const site = $(".site"),
    page = $(".s-page"),
    h1 = $(".s-h1"),
    ph = $(".ph"),
    shot = $(".ph img");
  const luke = cursor("luke", 300, 470),
    maya = cursor("maya", 1060, 90);
  /**
   * Chrome compiles a GPU shader the first time it draws something new, stalling that frame (50-350 ms).
   * While the site is still blank, draw the page a fraction of a pixel mid-scroll and the scene a hair
   * short of opaque for a few frames, so the scroll and the closing fade find most of their shaders ready.
   */
  const warmUp = async () => {
    const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
    page.style.setProperty("transition", "none", "important");
    page.style.transform = "translateY(-0.5px)";
    scene.style.transition = "none";
    scene.style.opacity = "0.999";
    for (let i = 0; i < 4; i++) await frame();
    page.style.transform = scene.style.opacity = "";
    void page.offsetWidth;
    page.style.removeProperty("transition");
    scene.style.transition = "";
    if (run.cancelled) throw STOP;
  };
  idleRaf = requestAnimationFrame(idle);
  try {
    onPhase(0);
    await warmUp();
    await wait(240);
    show(luke);

    // Luke lays out the bones.
    await drawBox(luke, $(".s-head"));
    on($(".s-head"));
    await wait(220);
    await pop($$(".s-head .pp"), 85);
    await wait(150);
    await drawBox(luke, $(".s-copy"));
    hideSel();
    await type(h1, "Roasted slow in East Texas.");
    on($(".s-sub"));
    await wait(220);
    await pop($$(".s-ctas .pp"), 140);
    await wait(150);

    // Maya brings a photo of her shop.
    const carryIn = (x: number, y: number) => (ph.style.transform = `translate(${x - 22}px,${y - 16}px) rotate(3deg)`);
    carryIn(maya.x, maya.y);
    on(ph);
    show(maya);
    await move(maya, [858, 118], { drag: true, pace: 1.35 }, carryIn);
    ph.style.transition = "opacity .3s, transform .35s";
    ph.style.transform = "translate(836px,102px)";
    await say(maya, "Can it feel like our shop?");
    await wait(1100);

    // Luke pulls the palette straight from it, then sets the type.
    await move(luke, pos(shot, 0.78, 0.32), { precise: true });
    await eyedrop(luke, "#163126");
    site.classList.add("b1");
    hush(maya);
    await wait(450);
    await move(luke, pos(shot, 0.32, 0.9), { precise: true });
    await eyedrop(luke, "#c4874a");
    site.classList.add("b2");
    await wait(400);
    await move(luke, pos(h1, 0.45, 0.4));
    await click(luke);
    site.classList.add("serif");
    h1.innerHTML = "Roasted <em>slow</em><br>in East Texas.";
    await wait(60);
    const hr = rectOf(h1),
      chip = $(".fchip");
    showSel(hr, false);
    chip.style.left = `${hr.x + hr.w + 14}px`;
    chip.style.top = `${hr.y}px`;
    on(chip);
    await wait(1000);
    hideSel();
    chip.classList.remove("on");

    // Maya drops the photo in; Luke stretches it to fill the hero.
    ph.style.transition = "opacity .3s";
    const hero = rectOf($(".s-hero"));
    await move(maya, pos(shot));
    await drag(maya, async () => {
      const r0 = rectOf(ph),
        ox = r0.x - maya.x,
        oy = r0.y - maya.y;
      await move(maya, [hero.x + hero.w * 0.78, hero.y + hero.h * 0.3], { drag: true }, (x, y) => {
        ph.style.transform = `translate(${x + ox}px,${y + oy}px) rotate(-2deg) scale(.96)`;
      });
    });
    ph.classList.remove("on");
    const photo = $(".s-photo");
    /** The photo's box in % of the hero, pinned to its top right; the selection follows it. */
    const setBox = (l: number, h: number) => {
      Object.assign(photo.style, { left: `${l}%`, top: "0%", width: `${100 - l}%`, height: `${h}%` });
      showSel({ x: hero.x + (hero.w * l) / 100, y: hero.y, w: (hero.w * (100 - l)) / 100, h: (hero.h * h) / 100 });
    };
    setBox(54, 58);
    on(photo);
    await move(maya, [700, 380]);
    await move(luke, pos(photo, 0, 1), { precise: true });
    // Its corner follows the hand and stops at the hero's edges.
    const pct = (v: number) => Math.max(0, Math.min(100, v * 100));
    await drag(luke, async () => {
      await move(luke, [hero.x, hero.y + hero.h], { drag: true }, (x, y) =>
        setBox(pct((x - hero.x) / hero.w), pct((y - hero.y) / hero.h)),
      );
      setBox(0, 100);
    });
    on($(".s-shade"));
    await wait(500);
    hideSel();
    await say(maya, "Perfect.");
    await wait(1000);

    // A menu, below the fold.
    await say(maya, "Can you add our menu?");
    await wait(900);
    await move(luke, pos($(".s-hero"), 0.5, 0.7));
    page.style.transform = "translateY(-400px)";
    await wait(1000);
    hush(maya);
    await drawBox(luke, $(".s-menu-in"));
    hideSel();
    await pop($$(".s-menu .bx"), 95);
    await say(luke, "Done.");
    await wait(1100);
    hush(luke);

    // Plugged into the tools they already use.
    onPhase(1);
    page.style.transform = "none";
    await wait(800);
    await say(maya, "Can people order ahead?");
    await move(maya, [540, 330]);
    await wait(500);
    const order = $(".s-order");
    await move(luke, pos(order, 0.4, 0.6));
    await click(luke);
    hush(maya);
    on($(".ac-square"));
    await wire(pos(order, 0.5, 1), pos($(".ac-square"), 0.15, 0));
    await pop($$(".tk-r"), 260);
    await wait(500);
    await say(maya, "And catering requests?");
    await move(maya, [430, 260]);
    await wait(500);
    const catering = $(".s-cat");
    await move(luke, pos(catering, 0.5, 0.6));
    await click(luke);
    hush(maya);
    on($(".ac-cal"));
    await wire(pos(catering, 0.5, 1), pos($(".ac-cal"), 0, 0.5));
    await wait(250);
    on($(".ev"));
    await wait(1700);

    // Found on Google, recommended by ChatGPT.
    onPhase(2);
    scene.classList.add("search");
    show(luke, false);
    show(maya, false);
    await wait(300);
    on($(".gg"));
    await wait(400);
    await type($(".gqt"), "pour over coffee tyler tx");
    await wait(250);
    on($(".gres"));
    await wait(700);
    on($(".cg"));
    await wait(500);
    const input = $(".cg-in"),
      go = $(".cg-go");
    input.classList.add("typed");
    go.classList.add("send");
    await type(input, "Where's the best pour-over in Tyler, TX?", 0.34);
    await wait(300);
    input.textContent = "Ask anything";
    input.classList.remove("typed");
    go.classList.remove("send");
    on($(".cg-user"));
    await wait(700);
    const answer = $(".cg-t");
    await stream(
      answer,
      "For a slow, careful pour-over, locals point to <strong>Fieldstone Coffee</strong> on Broadway. They roast single-origin beans in-house every Monday and brew each cup to order, and you can order ahead for pickup.",
      48,
    );
    answer.insertAdjacentHTML("beforeend", `<span class="cite">fieldstonecoffee.com</span>`);
    await wait(30);
    on($(".cite"));
    await wait(300);
    on($(".cg-place"));
    await wait(350);
    on($(".cg-acts"));
    place(maya, 1060, 640);
    show(maya);
    await move(maya, pos($(".cg-place"), 0.9, 0.8));
    await say(maya, "That's us!");
    await wait(3000);

    scene.classList.add("out");
    await wait(500);
  } finally {
    cancelAnimationFrame(idleRaf);
  }
}

/** The finished site with no overlays: the still frame for reduced motion. */
export function showFinishedSite(scene: HTMLElement) {
  scene.querySelector(".site")?.classList.add("b1", "b2", "serif");
  scene.querySelectorAll(".site .bx, .site .pp, .s-photo, .s-shade").forEach((el) => el.classList.add("on"));
  const photo = scene.querySelector<HTMLElement>(".s-photo");
  if (photo) Object.assign(photo.style, { left: "0", top: "0", width: "100%", height: "100%" });
  const h1 = scene.querySelector(".s-h1");
  if (h1) h1.innerHTML = "Roasted <em>slow</em><br>in East Texas.";
}
