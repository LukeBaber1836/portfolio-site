import { FilmDecoder, takeApart, type Piece } from "./decoder";
import { FPS, FRAMES, FRONT, PIECE } from "./timeline";

export type FilmSize = "lg" | "sm";

/** The build has its own clip, so scrubbing starts at the piece with the finished front in it. */
const FIRST_PIECE = Math.floor(FRONT / PIECE);
const STRIP_FROM = 272;
const STRIP_STEP = 8;
const STRIP_COLUMNS = 11;
/** Older browsers only: phones refuse more than a few videos at once. */
const MAX_VIDEOS = 3;

/**
 * Draws any film frame onto a canvas. Until a piece of the film has arrived,
 * frames come from a small preview strip, so scrubbing works right away.
 */
export class FilmPlayer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly files: (Uint8Array<ArrayBuffer> | undefined)[] = [];
  private readonly pieces: (Piece | undefined)[] = [];
  private readonly abort = new AbortController();
  private decoder?: FilmDecoder;
  /** The newest picture out of the decoder, drawn on the next tick of the page. */
  private picture?: { image: VideoFrame; frame: number };
  private readonly videos = new VideoShelf();
  private strip?: HTMLImageElement;
  private wanted = FRONT;
  /** The film frame on the canvas, or -1 for none or a preview. */
  private drawn = -1;
  private preview = -1;
  private seeking = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly size: FilmSize,
  ) {
    canvas.width = size === "lg" ? 1600 : 1280;
    canvas.height = size === "lg" ? 900 : 720;
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.ctx.imageSmoothingQuality = "high";
    if (FilmDecoder.supported()) {
      this.decoder = new FilmDecoder(
        (frame) => this.pieces[Math.floor(frame / PIECE)],
        (image, frame) => this.keep(image, frame),
        () => this.pump(),
        () => {
          this.decoder = undefined;
          this.pump();
        },
      );
    }
  }

  /** Downloads start now; nothing is decoded until `quiet`, so the opening clip has the machine to itself. */
  async load(quiet: Promise<void>) {
    void this.loadStrip(quiet);
    const left = Array.from({ length: Math.ceil(FRAMES / PIECE) - FIRST_PIECE }, (_, i) => FIRST_PIECE + i);
    const worker = async () => {
      while (left.length && !this.abort.signal.aborted) {
        // Fetch what the viewer needs next: the piece they are in, then the ones after it.
        const here = Math.floor(this.wanted / PIECE);
        left.sort((a, b) => rank(a, here) - rank(b, here));
        const piece = left.shift()!;
        try {
          await this.fetchPiece(piece, quiet);
        } catch {
          // A dropped connection must not leave a hole in the film: put it back in the queue.
          left.push(piece);
          await pause(1000);
        }
      }
    };
    await Promise.all([worker(), worker()]);
  }

  private async loadStrip(quiet: Promise<void>) {
    for (let i = 0; i < 5 && !this.strip && !this.abort.signal.aborted; i++) {
      if (i) await pause(1500);
      const strip = new Image();
      const loaded = new Promise<boolean>((resolve) => {
        strip.onload = () => resolve(true);
        strip.onerror = () => resolve(false);
      });
      strip.src = "/724/film/strip.webp";
      if (!(await loaded)) continue;
      await quiet;
      this.strip = strip;
      this.pump();
    }
  }

  private async fetchPiece(piece: number, quiet: Promise<void>) {
    const res = await fetch(`/724/film/${this.size}-${piece}.mp4`, { signal: this.abort.signal });
    if (!res.ok) throw new Error(`Film piece ${piece}: ${res.status}`);
    const file = new Uint8Array(await res.arrayBuffer());
    const parts = takeApart(file);
    await quiet;
    if (this.abort.signal.aborted) return;
    this.files[piece] = file;
    this.pieces[piece] = parts;
    this.pump();
  }

  /** Low Power Mode blocks video until the first touch. Call this from one. */
  wake() {
    this.videos.wake();
    this.pump();
  }

  /** Call on every tick of the page. */
  show(frame: number) {
    this.wanted = Math.min(FRAMES - 1, Math.max(FRONT, Math.round(frame)));
    if (this.picture) {
      const { image, frame: at } = this.picture;
      this.picture = undefined;
      if (this.closer(at)) this.draw(image, at);
      image.close();
    }
    this.pump();
  }

  /** True once the exact frame is on screen in full quality. */
  isShowing(frame: number) {
    return this.drawn === frame;
  }

  private closer(frame: number) {
    return this.drawn < 0 || Math.abs(frame - this.wanted) < Math.abs(this.drawn - this.wanted);
  }

  /** Phones have few decoded pictures to lend out, so hold on to one at most. */
  private keep(image: VideoFrame, frame: number) {
    const held = this.picture;
    const better = held
      ? Math.abs(frame - this.wanted) <= Math.abs(held.frame - this.wanted)
      : this.closer(frame);
    if (!better) return image.close();
    held?.image.close();
    this.picture = { image, frame };
  }

  private draw(image: CanvasImageSource, frame: number) {
    this.ctx.drawImage(image, 0, 0, this.canvas.width, this.canvas.height);
    this.drawn = frame;
    this.preview = -1;
  }

  private pump() {
    if (this.abort.signal.aborted || this.drawn === this.wanted || this.picture?.frame === this.wanted) return;
    const piece = Math.floor(this.wanted / PIECE);
    if (!this.pieces[piece]) this.drawStrip(this.wanted);
    else if (this.decoder) this.decoder.reach(this.wanted);
    else void this.seek(piece, this.wanted);
  }

  /** The way round for browsers without a decoder of their own. */
  private async seek(piece: number, frame: number) {
    if (this.seeking) return;
    this.seeking = true;
    const video = await this.videos.at(piece, this.files[piece]!, ((frame % PIECE) + 0.5) / FPS);
    this.seeking = false;
    if (this.abort.signal.aborted) return;
    if (video) this.draw(video, frame);
    else this.drawStrip(frame);
    // Without a picture, the next tick of the page tries again.
    if (video) this.pump();
  }

  private drawStrip(frame: number) {
    if (!this.strip) return;
    const i = Math.round((frame - STRIP_FROM) / STRIP_STEP);
    if (this.preview === i) return;
    const x = (i % STRIP_COLUMNS) * 320;
    const y = Math.floor(i / STRIP_COLUMNS) * 180;
    this.ctx.drawImage(this.strip, x, y, 320, 180, 0, 0, this.canvas.width, this.canvas.height);
    this.drawn = -1;
    this.preview = i;
  }

  destroy() {
    this.abort.abort();
    this.picture?.image.close();
    this.picture = undefined;
    this.decoder?.close();
    this.videos.clear();
  }
}

/** A few <video> elements, the one used longest ago making room for the next. */
class VideoShelf {
  private readonly open = new Map<number, { video: HTMLVideoElement; url: string; ready: boolean }>();

  /** The video of `piece` standing at `time`, or null if it will not hand over a picture. */
  async at(piece: number, file: Uint8Array<ArrayBuffer>, time: number) {
    let slot = this.open.get(piece);
    if (slot) {
      this.open.delete(piece);
    } else {
      while (this.open.size >= MAX_VIDEOS) this.drop(this.open.keys().next().value!);
      const url = URL.createObjectURL(new Blob([file], { type: "video/mp4" }));
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.src = url;
      slot = { video, url, ready: false };
    }
    this.open.set(piece, slot);
    const { video } = slot;
    if (video.readyState < 1) await once(video, "loadedmetadata", 3000);
    if (!slot.ready && !(await prime(video))) return null;
    const seeked = once(video, "seeked", 500);
    video.currentTime = time;
    await seeked;
    slot.ready ||= handsOverFrames(video);
    return slot.ready ? video : null;
  }

  wake() {
    for (const { video, ready } of this.open.values()) if (!ready) void prime(video);
  }

  private drop(piece: number) {
    const slot = this.open.get(piece);
    if (!slot) return;
    this.open.delete(piece);
    slot.video.removeAttribute("src");
    slot.video.load();
    URL.revokeObjectURL(slot.url);
  }

  clear() {
    [...this.open.keys()].forEach((piece) => this.drop(piece));
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const rank = (piece: number, here: number) =>
  piece >= here ? piece - here : 100 + here - piece;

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
