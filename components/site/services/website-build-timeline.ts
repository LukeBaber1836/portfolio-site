/**
 * The script for WebsiteBuildVisual: Luke (gold cursor) builds a client's site on
 * the page itself while Maya (the owner, green cursor) asks for changes; then the
 * site gets wired into Square and Google Calendar, and turns up on Google and in
 * ChatGPT. It drives the scene's DOM directly (class toggles, inline styles) on a
 * 1000 x 688 stage, so it runs once per mount and the component remounts to loop.
 */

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

type Cursor = { el: HTMLDivElement; x: number; y: number; c: string };
type Point = [number, number];
type Box = { x: number; y: number; w: number; h: number };

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export async function playWebsiteBuild(scene: HTMLElement, onPhase: (phase: number) => void, run: Run) {
  const $ = <T extends Element = HTMLElement>(s: string) => scene.querySelector(s) as T;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...scene.querySelectorAll(s)] as T[];
  const on = (el: Element) => el.classList.add("on");
  const top = $(".top");
  top.replaceChildren(); // a fresh cast, even if an earlier run was cut short

  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => setTimeout(() => (run.cancelled ? reject(STOP) : resolve()), ms));
  const tween = (ms: number, fn: (t: number) => void) =>
    new Promise<void>((resolve, reject) => {
      const t0 = performance.now();
      const frame = (now: number) => {
        if (run.cancelled) return reject(STOP);
        const p = Math.min(1, (now - t0) / ms);
        fn(easeInOut(p));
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
  const cursor = (who: keyof typeof PEOPLE, x: number, y: number): Cursor => {
    const p = PEOPLE[who],
      el = document.createElement("div");
    el.className = "cur away";
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = `--c:${p.c};--tb:${p.tb};--tt:${p.tt}`;
    el.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 2.5 21 9.6 13.2 12.4 10 20.6Z" fill="${p.c}" stroke="rgba(0,0,0,.35)" stroke-width="1" stroke-linejoin="round"/></svg><div class="tag"><b>${p.name}</b><span class="msg"><span></span></span></div>`;
    top.appendChild(el);
    const cur = { el, x, y, c: p.c };
    setXY(cur, x, y);
    return cur;
  };
  const show = (cur: Cursor, visible = true) => cur.el.classList.toggle("away", !visible);
  /** Glide along a gentle curve; `carry` moves anything held with the pointer. */
  const move = (cur: Cursor, [x, y]: Point, ms?: number, bend = 0.16, carry?: (x: number, y: number) => void) => {
    const x0 = cur.x,
      y0 = cur.y,
      dx = x - x0,
      dy = y - y0;
    const cx = x0 + dx / 2 - dy * bend,
      cy = y0 + dy / 2 + dx * bend;
    return tween(ms ?? Math.min(1100, 360 + Math.hypot(dx, dy) * 0.8), (t) => {
      const a = (1 - t) * (1 - t),
        b = 2 * (1 - t) * t,
        c = t * t;
      const px = a * x0 + b * cx + c * x,
        py = a * y0 + b * cy + c * y;
      setXY(cur, px, py);
      carry?.(px, py);
    });
  };
  const press = (cur: Cursor, down: boolean) => cur.el.classList.toggle("down", down);
  const click = async (cur: Cursor) => {
    press(cur, true);
    const r = document.createElement("span");
    r.className = "rip";
    r.style.cssText = `left:${cur.x}px;top:${cur.y}px;--c:${cur.c}`;
    top.appendChild(r);
    setTimeout(() => r.remove(), 600);
    await wait(130);
    press(cur, false);
    await wait(90);
  };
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

  const type = async (el: Element, text: string, ms = 36) => {
    el.classList.add("typing");
    for (let i = 1; i <= text.length; i++) {
      el.textContent = text.slice(0, i);
      await wait(ms);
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
  /** Drag out a box over `el`, the way you'd draw a frame in a design tool. */
  const drawBox = async (cur: Cursor, el: Element) => {
    const r = rectOf(el);
    await move(cur, [r.x, r.y]);
    press(cur, true);
    await tween(720, (t) => {
      showSel({ x: r.x, y: r.y, w: r.w * t, h: r.h * t });
      setXY(cur, r.x + r.w * t, r.y + r.h * t);
    });
    press(cur, false);
  };
  const eyedrop = async (cur: Cursor, color: string) => {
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
  };

  /* =============================== the script =============================== */
  const site = $(".site"),
    page = $(".s-page"),
    h1 = $(".s-h1"),
    ph = $(".ph"),
    shot = $(".ph img");
  const luke = cursor("luke", 300, 470),
    maya = cursor("maya", 1060, 90);
  onPhase(0);
  await wait(300);
  show(luke);

  // Luke lays out the bones.
  await drawBox(luke, $(".s-head"));
  on($(".s-head"));
  await wait(220);
  await pop($$(".s-head .pp"), 85);
  await wait(150);
  await drawBox(luke, $(".s-copy"));
  hideSel();
  await type(h1, "Roasted slow in East Texas.", 34);
  on($(".s-sub"));
  await wait(220);
  await pop($$(".s-ctas .pp"), 140);
  await wait(150);

  // Maya brings a photo of her shop.
  const carryIn = (x: number, y: number) => (ph.style.transform = `translate(${x - 22}px,${y - 16}px) rotate(3deg)`);
  carryIn(maya.x, maya.y);
  on(ph);
  show(maya);
  await move(maya, [858, 118], 1100, 0.08, carryIn);
  ph.style.transition = "opacity .3s, transform .35s";
  ph.style.transform = "translate(836px,102px)";
  await say(maya, "Can it feel like our shop?");
  await wait(1100);

  // Luke pulls the palette straight from it, then sets the type.
  await move(luke, pos(shot, 0.78, 0.32));
  await eyedrop(luke, "#163126");
  site.classList.add("b1");
  hush(maya);
  await wait(450);
  await move(luke, pos(shot, 0.32, 0.9));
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
  await move(maya, pos(shot), 600);
  press(maya, true);
  const r0 = rectOf(ph),
    ox = r0.x - maya.x,
    oy = r0.y - maya.y;
  const carryOver = (x: number, y: number) =>
    (ph.style.transform = `translate(${x + ox}px,${y + oy}px) rotate(-2deg) scale(.96)`);
  await move(maya, pos($(".s-hero"), 0.78, 0.3), 900, 0.1, carryOver);
  press(maya, false);
  ph.classList.remove("on");
  const photo = $(".s-photo");
  const setBox = (l: number, w: number, h: number) =>
    Object.assign(photo.style, { left: `${l}%`, top: "0%", width: `${w}%`, height: `${h}%` });
  setBox(54, 46, 58);
  on(photo);
  showSel(rectOf(photo));
  await move(maya, [700, 380], 700);
  await move(luke, pos(photo, 0, 1));
  press(luke, true);
  await tween(1000, (t) => {
    setBox(54 * (1 - t), 46 + 54 * t, 58 + 42 * t);
    showSel(rectOf(photo));
    setXY(luke, ...pos(photo, 0, 1));
  });
  press(luke, false);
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
  await move(maya, [540, 330], 700);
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
  await move(maya, [430, 260], 700);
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
  await type($(".gqt"), "pour over coffee tyler tx", 40);
  await wait(250);
  on($(".gres"));
  await wait(700);
  on($(".cg"));
  await wait(500);
  const input = $(".cg-in"),
    go = $(".cg-go");
  input.classList.add("typed");
  go.classList.add("send");
  await type(input, "Where's the best pour-over in Tyler, TX?", 26);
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
  setXY(maya, 1060, 640);
  show(maya);
  await move(maya, pos($(".cg-place"), 0.9, 0.8), 800);
  await say(maya, "That's us!");
  await wait(3000);

  scene.classList.add("out");
  await wait(500);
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
