import { FPS, FRAMES, FRONT, PIECE } from "./timeline";

export type FilmSize = "lg" | "sm";

/** The build has its own clip, so scrubbing starts at the piece with the finished front in it. */
const FIRST_PIECE = Math.floor(FRONT / PIECE);
const STRIP_FROM = 272;
const STRIP_STEP = 8;
const STRIP_COLUMNS = 11;

/**
 * Draws any film frame onto a canvas. Until a piece of the film has arrived,
 * frames come from a small preview strip, so scrubbing works right away.
 */
export class FilmPlayer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly videos: (HTMLVideoElement | undefined)[] = [];
  /** Videos known to draw onto a canvas. Some browsers seek fine but hand over nothing. */
  private readonly proven = new Set<HTMLVideoElement>();
  private readonly waiting = new Map<number, HTMLVideoElement>();
  private readonly urls: string[] = [];
  private readonly abort = new AbortController();
  private strip?: HTMLImageElement;
  private wanted = FRONT;
  private drawn = -1;
  private busy = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly size: FilmSize,
  ) {
    canvas.width = size === "lg" ? 1600 : 1280;
    canvas.height = size === "lg" ? 900 : 720;
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.ctx.imageSmoothingQuality = "high";
  }

  /** Downloads start now; nothing is decoded until `quiet`, so the opening clip has the machine to itself. */
  async load(quiet: Promise<void>) {
    const strip = new Image();
    strip.src = "/724/film/strip.webp";
    quiet.then(() => strip.decode()).then(
      () => {
        this.strip = strip;
        this.pump();
      },
      () => undefined,
    );
    const left = Array.from({ length: Math.ceil(FRAMES / PIECE) - FIRST_PIECE }, (_, i) => FIRST_PIECE + i);
    const worker = async () => {
      while (left.length && !this.abort.signal.aborted) {
        // Fetch what the viewer needs next: the piece they are in, then the ones after it.
        const here = Math.floor(this.wanted / PIECE);
        left.sort((a, b) => rank(a, here) - rank(b, here));
        const piece = left.shift()!;
        await this.fetchPiece(piece, quiet).catch(() => undefined);
      }
    };
    await Promise.all([worker(), worker()]);
  }

  private async fetchPiece(piece: number, quiet: Promise<void>) {
    const file = `/724/film/${this.size}-${piece}.mp4`;
    const res = await fetch(file, { signal: this.abort.signal });
    if (!res.ok) return;
    const film = await res.blob();
    await quiet;
    const url = URL.createObjectURL(film);
    if (this.abort.signal.aborted) return URL.revokeObjectURL(url);
    this.urls.push(url);
    // A local copy scrubs fastest; where the browser refuses one, use the file itself.
    const video = (await open(url)) ?? (await open(file));
    if (!video || this.abort.signal.aborted) return;
    if (await prime(video)) this.use(piece, video);
    else this.waiting.set(piece, video);
  }

  /** Low Power Mode blocks video until the first touch. Call this from one. */
  async wake() {
    for (const [piece, video] of [...this.waiting]) {
      if (await prime(video)) {
        this.waiting.delete(piece);
        this.use(piece, video);
      }
    }
  }

  private use(piece: number, video: HTMLVideoElement) {
    this.videos[piece] = video;
    if (Math.floor(this.wanted / PIECE) === piece) {
      this.drawn = -1;
      this.pump();
    }
  }

  show(frame: number) {
    this.wanted = Math.min(FRAMES - 1, Math.max(FRONT, Math.round(frame)));
    this.pump();
  }

  /** True once the exact frame is on screen in full quality. */
  isShowing(frame: number) {
    return this.drawn === frame;
  }

  private async pump() {
    if (this.busy || this.drawn === this.wanted) return;
    const frame = this.wanted;
    const video = this.videos[Math.floor(frame / PIECE)];
    if (!video) {
      this.drawStrip(frame);
      return;
    }
    this.busy = true;
    const seeked = once(video, "seeked", 500);
    video.currentTime = ((frame % PIECE) + 0.5) / FPS;
    await seeked;
    if (this.abort.signal.aborted) return;
    if (this.proven.has(video) || handsOverFrames(video)) {
      this.proven.add(video);
      this.ctx.drawImage(video, 0, 0, this.canvas.width, this.canvas.height);
    } else {
      this.drawStrip(frame);
    }
    this.drawn = frame;
    this.busy = false;
    this.pump();
  }

  private drawStrip(frame: number) {
    if (!this.strip) return;
    const i = Math.round((frame - STRIP_FROM) / STRIP_STEP);
    const x = (i % STRIP_COLUMNS) * 320;
    const y = Math.floor(i / STRIP_COLUMNS) * 180;
    this.ctx.drawImage(this.strip, x, y, 320, 180, 0, 0, this.canvas.width, this.canvas.height);
    this.drawn = -1;
  }

  destroy() {
    this.abort.abort();
    this.urls.forEach((u) => URL.revokeObjectURL(u));
    this.videos.forEach((v) => v?.removeAttribute("src"));
    this.waiting.clear();
  }
}

const rank = (piece: number, here: number) =>
  piece >= here ? piece - here : 100 + here - piece;

async function open(src: string) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = src;
  video.load();
  await once(video, "loadedmetadata", 6000);
  return video.error || video.readyState < 1 ? null : video;
}

/** Safari only hands frames to a canvas once a video has played, so play it for an instant. */
async function prime(video: HTMLVideoElement) {
  try {
    await Promise.race([video.play(), new Promise((_, reject) => setTimeout(reject, 3000))]);
    return true;
  } catch {
    return false;
  } finally {
    video.pause();
  }
}

function handsOverFrames(video: HTMLVideoElement) {
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  const ctx = probe.getContext("2d")!;
  ctx.drawImage(video, 0, 0, 1, 1);
  return ctx.getImageData(0, 0, 1, 1).data[3] > 0;
}

/** Resolves on the event, on an error, or after the timeout. */
function once(video: HTMLVideoElement, event: string, timeout: number) {
  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      video.removeEventListener(event, done);
      video.removeEventListener("error", done);
      resolve();
    };
    const timer = setTimeout(done, timeout);
    video.addEventListener(event, done);
    video.addEventListener("error", done);
  });
}
