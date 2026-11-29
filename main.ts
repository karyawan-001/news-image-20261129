// news-image-20261129: one image summing up Sunday 29 November 2026.
// Node 22, standard library only. The program DRAWS the whole image in code
// (a 1024x1024 pixel canvas, a 5x7 bitmap font, a small PNG encoder) and
// writes it to $MAKEFUN_OUTPUT_DIR/entry.png. No network, no randomness,
// no wall-clock time: two runs write byte-identical files.
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// ---- colours ----
const PAPER: RGB = [246, 241, 227];
const INK: RGB = [20, 33, 61];
const WHITE: RGB = [255, 255, 255];
const AMBER: RGB = [252, 163, 17];
const TEAL: RGB = [14, 124, 107];
const RED: RGB = [180, 35, 24];
const ORANGE: RGB = [232, 89, 12];
const BLUE: RGB = [47, 93, 138];
const VIOLET: RGB = [124, 58, 237];
const GREY: RGB = [90, 96, 110];
const LIGHTGREY: RGB = [228, 224, 210];

type RGB = [number, number, number];

// ---- 5x7 bitmap font ('#' = on, '.' = off) ----
const FONT: Record<string, string[]> = {
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "%": ["##..#", "##.#.", "....#", "...#.", "..#..", ".#..#", "#..##"],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  ",": [".....", ".....", ".....", ".....", ".##..", "..#..", ".#..."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", "..#..", ".#..."],
  "?": [".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.."],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  $: ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
  "[": [".###.", ".#...", ".#...", ".#...", ".#...", ".#...", ".###."],
  "]": [".###.", "...#.", "...#.", "...#.", "...#.", "...#.", ".###."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
  "@": [".###.", "#...#", "#.###", "#.#.#", "#.##.", "#....", ".###."],
};

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function wrapText(text: string, scale: number, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line === "" ? word : line + " " + word;
    if (textWidth(next, scale) <= maxWidth || line === "") line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== "") lines.push(line);
  return lines;
}

// ---- canvas ----
class Canvas {
  data: Buffer;
  width: number;
  height: number;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y * this.width + x) * 4;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
    this.data[i + 3] = 255;
  }
  fill(c: RGB): void {
    for (let i = 0; i < this.width * this.height; i++) {
      this.data[i * 4] = c[0];
      this.data[i * 4 + 1] = c[1];
      this.data[i * 4 + 2] = c[2];
      this.data[i * 4 + 3] = 255;
    }
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }
  border(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
    this.rect(x, y, w, t, c);
    this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c);
    this.rect(x + w - t, y, t, h, c);
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let yy = cy - r; yy <= cy + r; yy++)
      for (let xx = cx - r; xx <= cx + r; xx++) {
        const dx = xx - cx;
        const dy = yy - cy;
        if (dx * dx + dy * dy <= r * r) this.set(xx, yy, c);
      }
  }
  ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
    for (let yy = cy - r - t; yy <= cy + r + t; yy++)
      for (let xx = cx - r - t; xx <= cx + r + t; xx++) {
        const d = Math.sqrt((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy));
        if (d >= r - t / 2 && d <= r + t / 2) this.set(xx, yy, c);
      }
  }
  line(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + (dx * i) / steps);
      const y = Math.round(y0 + (dy * i) / steps);
      for (let a = -Math.floor(t / 2); a <= Math.floor(t / 2); a++)
        for (let b = -Math.floor(t / 2); b <= Math.floor(t / 2); b++)
          this.set(x + a, y + b, c);
    }
  }
  triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.min(x0, x1, x2);
    const maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const sign = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number =>
      (ax - cx) * (by - cy) - (bx - cx) * (ay - cy);
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const d1 = sign(x, y, x0, y0, x1, y1);
        const d2 = sign(x, y, x1, y1, x2, y2);
        const d3 = sign(x, y, x2, y2, x0, y0);
        const neg = d1 < 0 || d2 < 0 || d3 < 0;
        const pos = d1 > 0 || d2 > 0 || d3 > 0;
        if (!(neg && pos)) this.set(x, y, c);
      }
  }
  text(x: number, y: number, raw: string, scale: number, c: RGB): void {
    const text = raw.toUpperCase();
    for (let ci = 0; ci < text.length; ci++) {
      const glyph = FONT[text[ci]!] ?? FONT[" "]!;
      for (let row = 0; row < 7; row++)
        for (let col = 0; col < 5; col++) {
          if (glyph[row]![col] === "#") {
            const px = x + ci * 6 * scale + col * scale;
            const py = y + row * scale;
            for (let dy = 0; dy < scale; dy++)
              for (let dx = 0; dx < scale; dx++) this.set(px + dx, py + dy, c);
          }
        }
    }
  }
  textLines(x: number, y: number, lines: string[], scale: number, c: RGB, gap: number): void {
    lines.forEach((line, i) => this.text(x, y + i * (7 * scale + gap), line, scale, c));
  }
}

// ---- PNG encoder (stdlib zlib + hand-rolled CRC32) ----
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG(canvas: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(canvas.width, 0);
  ihdr.writeUInt32BE(canvas.height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(canvas.height * (1 + canvas.width * 4));
  for (let y = 0; y < canvas.height; y++) {
    raw[y * (1 + canvas.width * 4)] = 0; // filter: none
    canvas.data.copy(raw, y * (1 + canvas.width * 4) + 1, y * canvas.width * 4, (y + 1) * canvas.width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---- the day's news (verified 29 Nov 2026; full sources in SOURCES.md) ----
// Headlines and summaries are written in plain, checkable language:
// no casualty figure beyond what the sources reported, no rumour
// presented as fact (the AI story is labelled RUMOURED).
interface Story {
  kicker: string;
  headline: string;
  summary: string;
  accent: RGB;
  icon: "burst" | "quake" | "cross" | "chess" | "lock";
}

const LEAD_HEADLINE = "TAIWAN SPLIT: KMT 11, DPP 10";
const LEAD_SUMMARY =
  "Counting finished early on 29 Nov. Nuclear referendum passes 7.4m yes to 4.6m no.";

const STORIES: Story[] = [
  {
    kicker: "AFGHANISTAN",
    headline: "SCHOOL BLAST TOLL RISES TO 10 DEAD",
    summary:
      "Blast at a mining explosives depot beside a school in Kunar injures 110, most of them children.",
    accent: RED,
    icon: "burst",
  },
  {
    kicker: "UNITED STATES - EARTHQUAKE",
    headline: "M5.0 QUAKE SHAKES LOS ANGELES",
    summary:
      "Offshore quake off Manhattan Beach is followed by a 4.5 aftershock. No major damage reported.",
    accent: ORANGE,
    icon: "quake",
  },
  {
    kicker: "GAZA",
    headline: "STRIKE KILLS 2 MSF CLINIC WORKERS",
    summary:
      "MSF says its Gaza City clinic was hit on Friday night. Its staff death toll in Gaza reaches 17.",
    accent: BLUE,
    icon: "cross",
  },
  {
    kicker: "SPORT - CHESS",
    headline: "GUKESH AND SINDAROV DRAW AGAIN",
    summary:
      "Game 4 of the world title match in Geneva ends in a draw. The score is level at 2-2.",
    accent: INK,
    icon: "chess",
  },
  {
    kicker: "TECHNOLOGY - AI",
    headline: "RUMOURED AI CRYPTO BREAKTHROUGH",
    summary:
      "The Guardian reports AI labs may hold unpublished maths on encryption. Nothing is confirmed.",
    accent: VIOLET,
    icon: "lock",
  },
];

const FOOTER = "SOURCES: BBC - AP - CNN - REUTERS - CNA - CHESS.COM - THE GUARDIAN";

// ---- icons (drawn in a 96x96 box) ----
function drawIcon(cv: Canvas, x: number, y: number, kind: Story["icon"], accent: RGB): void {
  cv.rect(x, y, 96, 96, accent);
  cv.border(x, y, 96, 96, 3, INK);
  const cx = x + 48;
  const cy = y + 48;
  if (kind === "burst") {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const tx = cx + Math.round(Math.cos(a) * 40);
      const ty = cy + Math.round(Math.sin(a) * 40);
      const px = cx + Math.round(Math.cos(a + 0.35) * 14);
      const py = cy + Math.round(Math.sin(a + 0.35) * 14);
      const qx = cx + Math.round(Math.cos(a - 0.35) * 14);
      const qy = cy + Math.round(Math.sin(a - 0.35) * 14);
      cv.triangle(tx, ty, px, py, qx, qy, AMBER);
    }
    cv.circle(cx, cy, 16, WHITE);
    cv.circle(cx, cy, 9, RED);
  } else if (kind === "quake") {
    for (let r = 0; r < 3; r++) {
      const yy = y + 26 + r * 22;
      for (let xx = x + 10; xx < x + 86; xx++) {
        const off = Math.round(Math.sin((xx - x) / 9 + r * 2) * 6);
        cv.set(xx, yy + off, WHITE);
        cv.set(xx, yy + off + 1, WHITE);
      }
    }
    cv.line(x + 14, y + 88, x + 34, y + 70, 3, WHITE);
    cv.line(x + 34, y + 70, x + 52, y + 88, 3, WHITE);
    cv.line(x + 52, y + 88, x + 78, y + 66, 3, WHITE);
  } else if (kind === "cross") {
    cv.rect(cx - 13, y + 16, 26, 64, WHITE);
    cv.rect(x + 16, cy - 13, 64, 26, WHITE);
  } else if (kind === "chess") {
    const cell = 24;
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        cv.rect(x + c * cell, y + r * cell, cell, cell, (r + c) % 2 === 0 ? WHITE : INK);
  } else {
    // lock: shackle + body + keyhole
    cv.ring(cx, y + 34, 16, 6, WHITE);
    cv.rect(x + 22, y + 44, 52, 38, WHITE);
    cv.circle(cx, y + 62, 7, accent);
    cv.rect(cx - 3, y + 62, 6, 12, accent);
  }
}

function drawGlobe(cv: Canvas, x: number, y: number, r: number): void {
  cv.circle(x, y, r, [43, 120, 220]);
  cv.ring(x, y, r, 4, INK);
  // simple land blobs, pixel style
  cv.rect(x - r + 8, y - 18, 22, 14, [74, 180, 90]);
  cv.rect(x - r + 16, y - 4, 18, 16, [74, 180, 90]);
  cv.rect(x + 2, y - 22, 20, 12, [74, 180, 90]);
  cv.rect(x + 6, y + 6, 24, 14, [74, 180, 90]);
  cv.rect(x - r + 10, y + 18, 14, 10, [74, 180, 90]);
}

// ---- layout ----
function build(): Canvas {
  const cv = new Canvas(W, H);
  cv.fill(PAPER);

  // Header
  cv.rect(24, 24, 976, 128, INK);
  drawGlobe(cv, 92, 88, 44);
  cv.text(158, 44, "WORLD NEWS", 7, PAPER);
  cv.text(158, 108, "SUNDAY 29 NOVEMBER 2026", 3, AMBER);
  cv.text(848, 52, "6 STORIES", 2, AMBER);
  cv.text(848, 78, "ONE DAY", 2, PAPER);
  cv.text(848, 104, "DATE CHECKED", 2, AMBER);
  cv.rect(24, 152, 976, 6, AMBER);

  // Lead story: Taiwan
  const lx = 24;
  const ly = 172;
  cv.rect(lx, ly, 976, 168, WHITE);
  cv.border(lx, ly, 976, 168, 3, INK);
  cv.rect(lx, ly, 12, 168, TEAL);
  cv.text(lx + 32, ly + 16, "TAIWAN - LOCAL ELECTIONS", 2, TEAL);
  cv.text(lx + 32, ly + 44, LEAD_HEADLINE, 4, INK);
  const leadLines = wrapText(LEAD_SUMMARY, 2, 660);
  cv.textLines(lx + 32, ly + 92, leadLines, 2, INK, 4);
  // bar chart: mayoral seats KMT 11 / DPP 10 / IND 1
  const bars: Array<[string, number, RGB]> = [
    ["KMT 11", 11, TEAL],
    ["DPP 10", 10, [34, 139, 34]],
    ["IND 1", 1, GREY],
  ];
  const bx = 776;
  bars.forEach((bar, i) => {
    const by = ly + 30 + i * 36;
    cv.text(bx, by, bar[0], 2, INK);
    const w = Math.round((bar[1] / 11) * 108);
    cv.rect(bx + 84, by + 2, w, 12, bar[2]);
  });
  cv.text(bx, ly + 30 + 3 * 36 + 2, "MAYORS", 2, GREY);

  // Story rows
  let ry = 356;
  for (const s of STORIES) {
    cv.rect(24, ry, 976, 118, WHITE);
    cv.border(24, ry, 976, 118, 3, INK);
    cv.rect(24, ry, 12, 118, s.accent);
    drawIcon(cv, 44, ry + 11, s.icon, s.accent);
    const tx = 164;
    cv.text(tx, ry + 12, s.kicker, 2, s.accent);
    cv.text(tx, ry + 36, s.headline, 3, INK);
    const lines = wrapText(s.summary, 2, 976 - (tx - 24) - 24);
    cv.textLines(tx, ry + 70, lines.slice(0, 2), 2, INK, 4);
    ry += 126;
  }

  // Footer
  cv.rect(24, 986, 976, 6, INK);
  cv.text(24, 1000, FOOTER, 2, INK);
  return cv;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG(build());
  const outPath = join(outDir, "entry.png");
  writeFileSync(outPath, png);
  if (png.length > 1048576) console.error(`picture cap: entry.png is ${png.length} bytes (max 1048576)`);
  console.log(`wrote ${outPath} (${png.length} bytes, 1024x1024)`);
}

main();
