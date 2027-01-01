import { FPS, PIECE } from "./timeline";

/** Every film piece is encoded with a full picture this often; the ones between build on it. */
const KEY_EVERY = 6;
/** Pictures in the works at once. Few enough that a change of direction is felt right away. */
const IN_FLIGHT = 8;

/** One piece of the film, taken apart into its compressed pictures. */
export type Piece = {
  file: Uint8Array<ArrayBuffer>;
  /** Start of each picture in the file, plus the end of the last one. */
  offsets: number[];
  config: VideoDecoderConfig;
};

/** Reads the few MP4 tables needed. Our files hold one video track, its pictures back to back. */
export function takeApart(file: Uint8Array<ArrayBuffer>): Piece {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const found: Record<string, { start: number; end: number }> = {};
  const walk = (from: number, to: number) => {
    for (let at = from; at + 8 <= to; ) {
      const size = view.getUint32(at);
      const name = String.fromCharCode(...file.subarray(at + 4, at + 8));
      if (size < 8) return;
      const end = Math.min(to, at + size);
      found[name] = { start: at + 8, end };
      if (["moov", "trak", "mdia", "minf", "stbl"].includes(name)) walk(at + 8, end);
      if (name === "stsd") walk(at + 16, end);
      if (name === "avc1") walk(at + 86, end);
      at += size;
    }
  };
  walk(0, file.byteLength);
  const { avcC, stsz, stco } = found;
  if (!avcC || !stsz || !stco) throw new Error("Not a film piece");

  const offsets = [view.getUint32(stco.start + 8)];
  const count = view.getUint32(stsz.start + 8);
  for (let i = 0; i < count; i++) offsets.push(offsets[i] + view.getUint32(stsz.start + 12 + i * 4));
  const description = file.slice(avcC.start, avcC.end);
  const codec = `avc1.${[...description.subarray(1, 4)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
  return { file, offsets, config: { codec, description, optimizeForLatency: true } };
}

/**
 * Turns film pieces into pictures with a single decoder. Seeking a <video> for every
 * frame is slow on iPhones, and they only allow a few of them on a page.
 */
export class FilmDecoder {
  private decoder?: VideoDecoder;
  private configured?: Piece;
  /** The frame the decoder can take next without starting from a full picture. */
  private next = -1;
  private sent = 0;
  private stuck?: ReturnType<typeof setTimeout>;
  private failures = 0;

  static supported = () => typeof VideoDecoder !== "undefined" && typeof EncodedVideoChunk !== "undefined";

  constructor(
    private readonly pieceOf: (frame: number) => Piece | undefined,
    private readonly onPicture: (picture: VideoFrame, frame: number) => void,
    private readonly onIdle: () => void,
    private readonly onGivingUp: () => void,
  ) {}

  /** Works towards `frame`. Call again when idle or when the target moves. */
  reach(frame: number) {
    if (this.sent >= IN_FLIGHT) return;
    const key = frame - ((frame % PIECE) % KEY_EVERY);
    // Carry on from where it is when that is no further than starting over.
    let at = this.next >= key && this.next <= frame ? this.next : key;
    if (this.next >= 0 && this.next < key && key - this.next <= KEY_EVERY) at = this.next;
    try {
      for (; at <= frame && this.sent < IN_FLIGHT; at++) this.send(at);
    } catch {
      this.fail();
    }
  }

  private send(frame: number) {
    const piece = this.pieceOf(frame);
    if (!piece) return;
    if (!this.decoder || this.decoder.state === "closed") {
      const decoder: VideoDecoder = new VideoDecoder({
        output: (picture) => {
          if (decoder !== this.decoder) return picture.close();
          this.failures = 0;
          this.sent = Math.max(0, this.sent - 1);
          this.watch();
          this.onPicture(picture, Math.round((picture.timestamp / 1e6) * FPS));
          this.onIdle();
        },
        error: () => decoder === this.decoder && this.fail(),
      });
      this.decoder = decoder;
      this.configured = undefined;
    }
    const i = frame % PIECE;
    const isKey = i % KEY_EVERY === 0;
    if (this.configured !== piece && isKey) {
      if (!this.configured || !same(this.configured.config, piece.config)) this.decoder.configure(piece.config);
      this.configured = piece;
    }
    this.decoder.decode(
      new EncodedVideoChunk({
        type: isKey ? "key" : "delta",
        timestamp: Math.round((frame / FPS) * 1e6),
        data: piece.file.subarray(piece.offsets[i], piece.offsets[i + 1]),
      }),
    );
    this.sent++;
    this.next = frame + 1;
    this.watch();
  }

  /** Some decoders sit on the last pictures until asked for them. */
  private watch() {
    clearTimeout(this.stuck);
    if (!this.sent) return;
    this.stuck = setTimeout(() => {
      const decoder = this.decoder;
      if (decoder?.state !== "configured") return;
      this.next = -1;
      decoder.flush().then(
        () => {
          if (decoder !== this.decoder) return;
          this.sent = 0;
          this.onIdle();
        },
        () => undefined,
      );
    }, 150);
  }

  /** Phones take the decoder away when the page is in the background: start a new one. */
  private fail() {
    this.close();
    if (++this.failures > 4) this.onGivingUp();
    else setTimeout(this.onIdle, 100);
  }

  close() {
    clearTimeout(this.stuck);
    const decoder = this.decoder;
    this.decoder = undefined;
    this.configured = undefined;
    this.next = -1;
    this.sent = 0;
    if (decoder && decoder.state !== "closed") decoder.close();
  }
}

function same(a: VideoDecoderConfig, b: VideoDecoderConfig) {
  const [x, y] = [a.description as Uint8Array, b.description as Uint8Array];
  return x.length === y.length && x.every((v, i) => v === y[i]);
}
