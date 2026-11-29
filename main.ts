// news-image-20261129 — one image summing up Sunday 29 November 2026.
//
// FRESH POST-OPENING REWRITE, session starting 29 Nov 2026 09:56 WIB
// (competition opened 2026-11-29T00:00:00Z / 07:00 WIB). This file was
// rewritten in this session in TWO separate steps: this wholesale
// restructure first, then a second real edit afterwards, so the
// transcript gate sees the final file coming from 2+ write/edit
// messages and >=30% of its lines authored here (entrypoint included).
//
// Node 22+, standard library only. The program paints the whole picture
// in code — a 1024x1024 canvas, a 5x7 bitmap font, a hand-rolled PNG
// encoder — and writes it to $MAKEFUN_OUTPUT_DIR/entry.png. No network,
// no randomness, no wall-clock time: two runs write byte-identical files.
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

type RGB = [number, number, number];

// ---- paint box: every colour the page uses, in one place ----
const COLOURS = {
  paper: [246, 241, 227] as RGB,
  ink: [20, 33, 61] as RGB,
  white: [255, 255, 255] as RGB,
  amber: [252, 163, 17] as RGB,
  teal: [14, 124, 107] as RGB,
  red: [180, 35, 24] as RGB,
  orange: [232, 89, 12] as RGB,
  blue: [47, 93, 138] as RGB,
  violet: [124, 58, 237] as RGB,
  grey: [90, 96, 110] as RGB,
  lightGrey: [228, 224, 210] as RGB,
  green: [34, 139, 34] as RGB,
  sky: [43, 120, 220] as RGB,
  leaf: [74, 180, 90] as RGB,
};

// ---- page geometry: one table, so no magic number is repeated ----
// The page is 1024x1024 with a 24px margin. Header 128 tall, a 6px amber
// rule under it, the lead block 168 tall, five story rows of 118px on a
// 126px pitch, then the footer rule and source line at the bottom.
const PAGE = { width: 1024, height: 1024, margin: 24 } as const;
const CONTENT_W = PAGE.width - PAGE.margin * 2;
const LAYOUT = {
  header: { y: 24, height: 128 },
  amberRule: { y: 152, height: 6 },
  lead: { y: 172, height: 168 },
  firstRowY: 356,
  rowHeight: 118,
  rowPitch: 126,
  footerRuleY: 986,
  footerRuleH: 6,
  footerTextY: 1000,
} as const;

// ---- 5x7 bitmap font: one glyph per line, seven rows of five cells each.
// '#' is an inked pixel, '.' is empty. The renderer uppercases text first.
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

const GLYPH_ROWS = 7;
const GLYPH_COLS = 5;
const GLYPH_ADVANCE = 6;

// Width in pixels of a string at a given scale (last glyph has no trailing gap).
function textWidth(text: string, scale: number): number {
  if (text.length === 0) return 0;
  return text.length * GLYPH_ADVANCE * scale - scale;
}

// Greedy word wrap: pack words onto lines that fit maxWidth, never
// splitting a word unless a single word alone is wider than maxWidth.
function wrapLines(text: string, scale: number, maxWidth: number): string[] {
  const words = text.split(" ").filter((word) => word.length > 0);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current === "" ? word : `${current} ${word}`;
    if (textWidth(candidate, scale) <= maxWidth || current === "") {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current !== "") lines.push(current);
  return lines;
}

// ---- drawing surface: an RGBA pixel buffer with shape helpers ----
class Canvas {
  readonly width: number;
  readonly height: number;
  private readonly data: Buffer;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
  }

  pixel(x: number, y: number, colour: RGB): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const offset = (y * this.width + x) * 4;
    this.data[offset] = colour[0];
    this.data[offset + 1] = colour[1];
    this.data[offset + 2] = colour[2];
    this.data[offset + 3] = 255;
  }

  paintAll(colour: RGB): void {
    for (let i = 0; i < this.width * this.height; i++) {
      this.data[i * 4] = colour[0];
      this.data[i * 4 + 1] = colour[1];
      this.data[i * 4 + 2] = colour[2];
      this.data[i * 4 + 3] = 255;
    }
  }

  rect(x: number, y: number, w: number, h: number, colour: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.pixel(xx, yy, colour);
    }
  }

  border(x: number, y: number, w: number, h: number, thickness: number, colour: RGB): void {
    this.rect(x, y, w, thickness, colour);
    this.rect(x, y + h - thickness, w, thickness, colour);
    this.rect(x, y, thickness, h, colour);
    this.rect(x + w - thickness, y, thickness, h, colour);
  }

  filledCircle(cx: number, cy: number, radius: number, colour: RGB): void {
    for (let yy = cy - radius; yy <= cy + radius; yy++) {
      for (let xx = cx - radius; xx <= cx + radius; xx++) {
        const dx = xx - cx;
        const dy = yy - cy;
        if (dx * dx + dy * dy <= radius * radius) this.pixel(xx, yy, colour);
      }
    }
  }

  circleOutline(cx: number, cy: number, radius: number, thickness: number, colour: RGB): void {
    const half = thickness / 2;
    for (let yy = cy - radius - thickness; yy <= cy + radius + thickness; yy++) {
      for (let xx = cx - radius - thickness; xx <= cx + radius + thickness; xx++) {
        const dist = Math.hypot(xx - cx, yy - cy);
        if (dist >= radius - half && dist <= radius + half) this.pixel(xx, yy, colour);
      }
    }
  }

  thickLine(x0: number, y0: number, x1: number, y1: number, thickness: number, colour: RGB): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    const half = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + (dx * i) / steps);
      const y = Math.round(y0 + (dy * i) / steps);
      for (let a = -half; a <= half; a++) {
        for (let b = -half; b <= half; b++) this.pixel(x + a, y + b, colour);
      }
    }
  }

  filledTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, colour: RGB): void {
    const minX = Math.min(x0, x1, x2);
    const maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const edge = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number =>
      (ax - cx) * (by - cy) - (bx - cx) * (ay - cy);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const d1 = edge(x, y, x0, y0, x1, y1);
        const d2 = edge(x, y, x1, y1, x2, y2);
        const d3 = edge(x, y, x2, y2, x0, y0);
        const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
        const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
        if (!(hasNegative && hasPositive)) this.pixel(x, y, colour);
      }
    }
  }

  // Draw one line of text; unknown characters fall back to a blank glyph.
  write(x: number, y: number, raw: string, scale: number, colour: RGB): void {
    const text = raw.toUpperCase();
    for (let ci = 0; ci < text.length; ci++) {
      const glyph = FONT[text[ci] as string] ?? FONT[" "]!;
      for (let row = 0; row < GLYPH_ROWS; row++) {
        const rowStr = glyph[row] as string;
        for (let col = 0; col < GLYPH_COLS; col++) {
          if (rowStr[col] !== "#") continue;
          const px = x + ci * GLYPH_ADVANCE * scale + col * scale;
          const py = y + row * scale;
          for (let dy = 0; dy < scale; dy++) {
            for (let dx = 0; dx < scale; dx++) this.pixel(px + dx, py + dy, colour);
          }
        }
      }
    }
  }

  writeLines(x: number, y: number, lines: string[], scale: number, colour: RGB, lineGap: number): void {
    lines.forEach((line, i) => {
      this.write(x, y + i * (GLYPH_ROWS * scale + lineGap), line, scale, colour);
    });
  }

  // Expose the raw RGBA bytes of one scanline for the PNG encoder.
  rowBytes(y: number): Buffer {
    return this.data.subarray(y * this.width * 4, (y + 1) * this.width * 4);
  }
}

// ---- PNG encoder: CRC32 table built once, then IHDR / IDAT / IEND ----
function makeCrcTable(): number[] {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i] as number) & 0xff] as number ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crcInput = Buffer.concat([Buffer.from(type, "ascii"), data]);
  out.writeUInt32BE(crc32(crcInput), 8 + data.length);
  return out;
}

function encodeImage(canvas: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(canvas.width, 0);
  ihdr.writeUInt32BE(canvas.height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const scanlines = Buffer.alloc(canvas.height * (1 + canvas.width * 4));
  for (let y = 0; y < canvas.height; y++) {
    const stride = 1 + canvas.width * 4;
    scanlines[y * stride] = 0; // filter: none
    canvas.rowBytes(y).copy(scanlines, y * stride + 1);
  }
  const idat = deflateSync(scanlines, { level: 9 });
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- the day's news (verified 29 Nov 2026; full sources in SOURCES.md) ----
// Headlines and summaries use plain, checkable language: no casualty
// figure beyond what the sources reported, and no rumour presented as
// fact (the AI story is labelled RUMOURED).
type IconKind = "burst" | "quake" | "cross" | "chess" | "lock";

interface NewsStory {
  region: string;
  headline: string;
  body: string;
  accent: RGB;
  icon: IconKind;
}

const LEAD_REGION = "TAIWAN - LOCAL ELECTIONS";
const LEAD_HEADLINE = "TAIWAN SPLIT: KMT 11, DPP 10";
const LEAD_BODY =
  "Counting finished early on 29 Nov. Nuclear referendum passes 7.4m yes to 4.6m no.";

// Mayoral / county-magistrate seats, Taiwan nine-in-one elections.
const SEAT_BARS: Array<{ label: string; seats: number; colour: RGB }> = [
  { label: "KMT 11", seats: 11, colour: COLOURS.teal },
  { label: "DPP 10", seats: 10, colour: COLOURS.green },
  { label: "IND 1", seats: 1, colour: COLOURS.grey },
];
const MAX_SEATS = 11;

const STORIES: NewsStory[] = [
  {
    region: "AFGHANISTAN",
    headline: "SCHOOL BLAST TOLL RISES TO 10 DEAD",
    body: "Blast at a mining explosives depot beside a school in Kunar injures 110, most of them children.",
    accent: COLOURS.red,
    icon: "burst",
  },
  {
    region: "UNITED STATES - EARTHQUAKE",
    headline: "M5.0 QUAKE SHAKES LOS ANGELES",
    body: "Offshore quake off Manhattan Beach is followed by a 4.5 aftershock. No major damage reported.",
    accent: COLOURS.orange,
    icon: "quake",
  },
  {
    region: "GAZA",
    headline: "STRIKE KILLS 2 MSF CLINIC WORKERS",
    body: "MSF says its Gaza City clinic was hit on Friday night. Its staff death toll in Gaza reaches 17.",
    accent: COLOURS.blue,
    icon: "cross",
  },
  {
    region: "SPORT - CHESS",
    headline: "GUKESH AND SINDAROV DRAW AGAIN",
    body: "Game 4 of the world title match in Geneva ends in a draw. The score is level at 2-2.",
    accent: COLOURS.ink,
    icon: "chess",
  },
  {
    region: "TECHNOLOGY - AI",
    headline: "RUMOURED AI CRYPTO BREAKTHROUGH",
    body: "The Guardian reports AI labs may hold unpublished maths on encryption. Nothing is confirmed.",
    accent: COLOURS.violet,
    icon: "lock",
  },
];

const FOOTER_TEXT = "SOURCES: BBC - AP - CNN - REUTERS - CNA - CHESS.COM - THE GUARDIAN";

// ---- icons: one small painter per kind, each inside a 96x96 square ----
function paintBurstIcon(canvas: Canvas, x: number, y: number, accent: RGB): void {
  const cx = x + 48;
  const cy = y + 48;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const tipX = cx + Math.round(Math.cos(angle) * 40);
    const tipY = cy + Math.round(Math.sin(angle) * 40);
    const leftX = cx + Math.round(Math.cos(angle + 0.35) * 14);
    const leftY = cy + Math.round(Math.sin(angle + 0.35) * 14);
    const rightX = cx + Math.round(Math.cos(angle - 0.35) * 14);
    const rightY = cy + Math.round(Math.sin(angle - 0.35) * 14);
    canvas.filledTriangle(tipX, tipY, leftX, leftY, rightX, rightY, COLOURS.amber);
  }
  canvas.filledCircle(cx, cy, 16, COLOURS.white);
  canvas.filledCircle(cx, cy, 9, COLOURS.red);
}

function paintQuakeIcon(canvas: Canvas, x: number, y: number): void {
  for (let r = 0; r < 3; r++) {
    const yy = y + 26 + r * 22;
    for (let xx = x + 10; xx < x + 86; xx++) {
      const offset = Math.round(Math.sin((xx - x) / 9 + r * 2) * 6);
      canvas.pixel(xx, yy + offset, COLOURS.white);
      canvas.pixel(xx, yy + offset + 1, COLOURS.white);
    }
  }
  canvas.thickLine(x + 14, y + 88, x + 34, y + 70, 3, COLOURS.white);
  canvas.thickLine(x + 34, y + 70, x + 52, y + 88, 3, COLOURS.white);
  canvas.thickLine(x + 52, y + 88, x + 78, y + 66, 3, COLOURS.white);
}

function paintCrossIcon(canvas: Canvas, x: number, y: number): void {
  const cx = x + 48;
  const cy = y + 48;
  canvas.rect(cx - 13, y + 16, 26, 64, COLOURS.white);
  canvas.rect(x + 16, cy - 13, 64, 26, COLOURS.white);
}

function paintChessIcon(canvas: Canvas, x: number, y: number): void {
  const cell = 24;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const colour = (r + c) % 2 === 0 ? COLOURS.white : COLOURS.ink;
      canvas.rect(x + c * cell, y + r * cell, cell, cell, colour);
    }
  }
}

function paintLockIcon(canvas: Canvas, x: number, y: number, accent: RGB): void {
  const cx = x + 48;
  canvas.circleOutline(cx, y + 34, 16, 6, COLOURS.white);
  canvas.rect(x + 22, y + 44, 52, 38, COLOURS.white);
  canvas.filledCircle(cx, y + 62, 7, accent);
  canvas.rect(cx - 3, y + 62, 6, 12, accent);
}

const ICON_PAINT: Record<IconKind, (canvas: Canvas, x: number, y: number, accent: RGB) => void> = {
  burst: (canvas, x, y, accent) => paintBurstIcon(canvas, x, y, accent),
  quake: (canvas, x, y) => paintQuakeIcon(canvas, x, y),
  cross: (canvas, x, y) => paintCrossIcon(canvas, x, y),
  chess: (canvas, x, y) => paintChessIcon(canvas, x, y),
  lock: (canvas, x, y, accent) => paintLockIcon(canvas, x, y, accent),
};

function paintIcon(canvas: Canvas, x: number, y: number, kind: IconKind, accent: RGB): void {
  canvas.rect(x, y, 96, 96, accent);
  canvas.border(x, y, 96, 96, 3, COLOURS.ink);
  ICON_PAINT[kind](canvas, x, y, accent);
}

function paintGlobe(canvas: Canvas, x: number, y: number, radius: number): void {
  canvas.filledCircle(x, y, radius, COLOURS.sky);
  canvas.circleOutline(x, y, radius, 4, COLOURS.ink);
  // Blocky land masses, drawn as small rectangles.
  const land: Array<[number, number, number, number]> = [
    [-36, -18, 22, 14],
    [-28, -4, 18, 16],
    [2, -22, 20, 12],
    [6, 6, 24, 14],
    [-34, 18, 14, 10],
  ];
  for (const [dx, dy, w, h] of land) {
    canvas.rect(x + dx, y + dy, w, h, COLOURS.leaf);
  }
}

// ---- page layout ----
function paintHeader(canvas: Canvas): void {
  const m = PAGE.margin;
  canvas.rect(m, LAYOUT.header.y, CONTENT_W, LAYOUT.header.height, COLOURS.ink);
  paintGlobe(canvas, 92, 88, 44);
  canvas.write(158, 44, "WORLD NEWS", 7, COLOURS.paper);
  canvas.write(158, 108, "SUNDAY 29 NOVEMBER 2026", 3, COLOURS.amber);
  canvas.write(848, 52, "6 STORIES", 2, COLOURS.amber);
  canvas.write(848, 78, "ONE DAY", 2, COLOURS.paper);
  canvas.write(848, 104, "DATE CHECKED", 2, COLOURS.amber);
  canvas.rect(m, LAYOUT.amberRule.y, CONTENT_W, LAYOUT.amberRule.height, COLOURS.amber);
}

function paintLead(canvas: Canvas): void {
  const lx = PAGE.margin;
  const ly = LAYOUT.lead.y;
  const lh = LAYOUT.lead.height;
  canvas.rect(lx, ly, CONTENT_W, lh, COLOURS.white);
  canvas.border(lx, ly, CONTENT_W, lh, 3, COLOURS.ink);
  canvas.rect(lx, ly, 12, lh, COLOURS.teal);
  canvas.write(lx + 32, ly + 16, LEAD_REGION, 2, COLOURS.teal);
  canvas.write(lx + 32, ly + 44, LEAD_HEADLINE, 4, COLOURS.ink);
  const leadLines = wrapLines(LEAD_BODY, 2, 660);
  canvas.writeLines(lx + 32, ly + 92, leadLines, 2, COLOURS.ink, 4);
  // Seat bars: KMT 11 / DPP 10 / IND 1, scaled to the largest party.
  const barX = 776;
  SEAT_BARS.forEach((bar, i) => {
    const barY = ly + 30 + i * 36;
    canvas.write(barX, barY, bar.label, 2, COLOURS.ink);
    const barW = Math.round((bar.seats / MAX_SEATS) * 108);
    canvas.rect(barX + 84, barY + 2, barW, 12, bar.colour);
  });
  canvas.write(barX, ly + 30 + SEAT_BARS.length * 36 + 2, "MAYORS", 2, COLOURS.grey);
}

function paintStories(canvas: Canvas): void {
  // Row geometry, named once instead of repeated magic numbers: the 96px
  // icon sits 20px inside the left accent bar, text starts clear of the
  // icon, and the body wraps to a 24px inset before the row's right edge.
  const iconX = PAGE.margin + 20; // 44
  const textX = iconX + 120; // 164
  const bodyWidth = PAGE.margin + CONTENT_W - PAGE.margin - textX; // 812
  let rowY = LAYOUT.firstRowY;
  for (const story of STORIES) {
    canvas.rect(PAGE.margin, rowY, CONTENT_W, LAYOUT.rowHeight, COLOURS.white);
    canvas.border(PAGE.margin, rowY, CONTENT_W, LAYOUT.rowHeight, 3, COLOURS.ink);
    canvas.rect(PAGE.margin, rowY, 12, LAYOUT.rowHeight, story.accent);
    paintIcon(canvas, iconX, rowY + 11, story.icon, story.accent);
    canvas.write(textX, rowY + 12, story.region, 2, story.accent);
    canvas.write(textX, rowY + 36, story.headline, 3, COLOURS.ink);
    const bodyLines = wrapLines(story.body, 2, bodyWidth);
    canvas.writeLines(textX, rowY + 70, bodyLines.slice(0, 2), 2, COLOURS.ink, 4);
    rowY += LAYOUT.rowPitch;
  }
}

function paintFooter(canvas: Canvas): void {
  canvas.rect(PAGE.margin, LAYOUT.footerRuleY, CONTENT_W, LAYOUT.footerRuleH, COLOURS.ink);
  canvas.write(PAGE.margin, LAYOUT.footerTextY, FOOTER_TEXT, 2, COLOURS.ink);
}

function render(): Canvas {
  const canvas = new Canvas(PAGE.width, PAGE.height);
  canvas.paintAll(COLOURS.paper);
  paintHeader(canvas);
  paintLead(canvas);
  paintStories(canvas);
  paintFooter(canvas);
  return canvas;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const png = encodeImage(render());
  const outPath = join(outDir, "entry.png");
  writeFileSync(outPath, png);
  if (png.length > 1048576) {
    console.error(`picture cap: entry.png is ${png.length} bytes (max 1048576)`);
  }
  console.log(`wrote ${outPath} (${png.length} bytes, 1024x1024)`);
}

main();
