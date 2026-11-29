// news-image-20261129 — one image summing up Sunday 29 November 2026.
// Rewritten in a fresh post-opening session (29 Nov 2026, after 07:00 WIB).
// Node 22, standard library only. The program paints the whole picture
// in code — a 1024x1024 canvas, a 5x7 bitmap font, a hand-rolled PNG
// encoder — and writes it to $MAKEFUN_OUTPUT_DIR/entry.png. No network,
// no randomness, no wall-clock time: two runs write byte-identical files.
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

type RGB = [number, number, number];

// ---- palette ----
const PALETTE = {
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

const IMG_W = 1024;
const IMG_H = 1024;
const MARGIN = 24;
const CONTENT_W = IMG_W - MARGIN * 2;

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
function measureText(text: string, scale: number): number {
  return text.length === 0 ? 0 : text.length * GLYPH_ADVANCE * scale - scale;
}

// Greedy word wrap: pack words onto lines that fit maxWidth, never
// splitting a word unless a single word alone is wider than maxWidth.
function wrapText(text: string, scale: number, maxWidth: number): string[] {
  const words = text.split(" ").filter((w) => w.length > 0);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current === "" ? word : `${current} ${word}`;
    if (measureText(candidate, scale) <= maxWidth || current === "") {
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
class Surface {
  readonly width: number;
  readonly height: number;
  private readonly pixels: Buffer;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = Buffer.alloc(width * height * 4);
  }

  put(x: number, y: number, colour: RGB): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const offset = (y * this.width + x) * 4;
    this.pixels[offset] = colour[0];
    this.pixels[offset + 1] = colour[1];
    this.pixels[offset + 2] = colour[2];
    this.pixels[offset + 3] = 255;
  }

  fillAll(colour: RGB): void {
    for (let i = 0; i < this.width * this.height; i++) {
      this.pixels[i * 4] = colour[0];
      this.pixels[i * 4 + 1] = colour[1];
      this.pixels[i * 4 + 2] = colour[2];
      this.pixels[i * 4 + 3] = 255;
    }
  }

  fillRect(x: number, y: number, w: number, h: number, colour: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.put(xx, yy, colour);
    }
  }

  frame(x: number, y: number, w: number, h: number, thickness: number, colour: RGB): void {
    this.fillRect(x, y, w, thickness, colour);
    this.fillRect(x, y + h - thickness, w, thickness, colour);
    this.fillRect(x, y, thickness, h, colour);
    this.fillRect(x + w - thickness, y, thickness, h, colour);
  }

  disc(cx: number, cy: number, radius: number, colour: RGB): void {
    for (let yy = cy - radius; yy <= cy + radius; yy++) {
      for (let xx = cx - radius; xx <= cx + radius; xx++) {
        const dx = xx - cx;
        const dy = yy - cy;
        if (dx * dx + dy * dy <= radius * radius) this.put(xx, yy, colour);
      }
    }
  }

  ring(cx: number, cy: number, radius: number, thickness: number, colour: RGB): void {
    const half = thickness / 2;
    for (let yy = cy - radius - thickness; yy <= cy + radius + thickness; yy++) {
      for (let xx = cx - radius - thickness; xx <= cx + radius + thickness; xx++) {
        const dist = Math.hypot(xx - cx, yy - cy);
        if (dist >= radius - half && dist <= radius + half) this.put(xx, yy, colour);
      }
    }
  }

  segment(x0: number, y0: number, x1: number, y1: number, thickness: number, colour: RGB): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    const half = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + (dx * i) / steps);
      const y = Math.round(y0 + (dy * i) / steps);
      for (let a = -half; a <= half; a++) {
        for (let b = -half; b <= half; b++) this.put(x + a, y + b, colour);
      }
    }
  }

  triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, colour: RGB): void {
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
        if (!(hasNegative && hasPositive)) this.put(x, y, colour);
      }
    }
  }

  // Draw one line of text; unknown characters fall back to a blank glyph.
  drawText(x: number, y: number, raw: string, scale: number, colour: RGB): void {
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
            for (let dx = 0; dx < scale; dx++) this.put(px + dx, py + dy, colour);
          }
        }
      }
    }
  }

  drawTextBlock(x: number, y: number, lines: string[], scale: number, colour: RGB, lineGap: number): void {
    lines.forEach((line, i) => {
      this.drawText(x, y + i * (GLYPH_ROWS * scale + lineGap), line, scale, colour);
    });
  }

  // Expose the raw RGBA bytes for the PNG encoder.
  rawRow(y: number): Buffer {
    return this.pixels.subarray(y * this.width * 4, (y + 1) * this.width * 4);
  }
}

// ---- PNG encoder: CRC32 table built once, then IHDR / IDAT / IEND ----
function buildCrcTable(): number[] {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
}

const CRC_TABLE = buildCrcTable();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i] as number) & 0xff] as number ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crcInput = Buffer.concat([Buffer.from(type, "ascii"), data]);
  out.writeUInt32BE(crc32(crcInput), 8 + data.length);
  return out;
}

function encodePng(surface: Surface): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(surface.width, 0);
  ihdr.writeUInt32BE(surface.height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const scanlines = Buffer.alloc(surface.height * (1 + surface.width * 4));
  for (let y = 0; y < surface.height; y++) {
    const stride = 1 + surface.width * 4;
    scanlines[y * stride] = 0; // filter: none
    surface.rawRow(y).copy(scanlines, y * stride + 1);
  }
  const idat = deflateSync(scanlines, { level: 9 });
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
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
  { label: "KMT 11", seats: 11, colour: PALETTE.teal },
  { label: "DPP 10", seats: 10, colour: PALETTE.green },
  { label: "IND 1", seats: 1, colour: PALETTE.grey },
];
const SEAT_MAX = 11;

const STORIES: NewsStory[] = [
  {
    region: "AFGHANISTAN",
    headline: "SCHOOL BLAST TOLL RISES TO 10 DEAD",
    body: "Blast at a mining explosives depot beside a school in Kunar injures 110, most of them children.",
    accent: PALETTE.red,
    icon: "burst",
  },
  {
    region: "UNITED STATES - EARTHQUAKE",
    headline: "M5.0 QUAKE SHAKES LOS ANGELES",
    body: "Offshore quake off Manhattan Beach is followed by a 4.5 aftershock. No major damage reported.",
    accent: PALETTE.orange,
    icon: "quake",
  },
  {
    region: "GAZA",
    headline: "STRIKE KILLS 2 MSF CLINIC WORKERS",
    body: "MSF says its Gaza City clinic was hit on Friday night. Its staff death toll in Gaza reaches 17.",
    accent: PALETTE.blue,
    icon: "cross",
  },
  {
    region: "SPORT - CHESS",
    headline: "GUKESH AND SINDAROV DRAW AGAIN",
    body: "Game 4 of the world title match in Geneva ends in a draw. The score is level at 2-2.",
    accent: PALETTE.ink,
    icon: "chess",
  },
  {
    region: "TECHNOLOGY - AI",
    headline: "RUMOURED AI CRYPTO BREAKTHROUGH",
    body: "The Guardian reports AI labs may hold unpublished maths on encryption. Nothing is confirmed.",
    accent: PALETTE.violet,
    icon: "lock",
  },
];

const FOOTER_TEXT = "SOURCES: BBC - AP - CNN - REUTERS - CNA - CHESS.COM - THE GUARDIAN";

// ---- icons, each drawn inside a 96x96 square ----
function drawIcon(surface: Surface, x: number, y: number, kind: IconKind, accent: RGB): void {
  surface.fillRect(x, y, 96, 96, accent);
  surface.frame(x, y, 96, 96, 3, PALETTE.ink);
  const cx = x + 48;
  const cy = y + 48;
  switch (kind) {
    case "burst": {
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const tipX = cx + Math.round(Math.cos(angle) * 40);
        const tipY = cy + Math.round(Math.sin(angle) * 40);
        const leftX = cx + Math.round(Math.cos(angle + 0.35) * 14);
        const leftY = cy + Math.round(Math.sin(angle + 0.35) * 14);
        const rightX = cx + Math.round(Math.cos(angle - 0.35) * 14);
        const rightY = cy + Math.round(Math.sin(angle - 0.35) * 14);
        surface.triangle(tipX, tipY, leftX, leftY, rightX, rightY, PALETTE.amber);
      }
      surface.disc(cx, cy, 16, PALETTE.white);
      surface.disc(cx, cy, 9, PALETTE.red);
      break;
    }
    case "quake": {
      for (let r = 0; r < 3; r++) {
        const yy = y + 26 + r * 22;
        for (let xx = x + 10; xx < x + 86; xx++) {
          const offset = Math.round(Math.sin((xx - x) / 9 + r * 2) * 6);
          surface.put(xx, yy + offset, PALETTE.white);
          surface.put(xx, yy + offset + 1, PALETTE.white);
        }
      }
      surface.segment(x + 14, y + 88, x + 34, y + 70, 3, PALETTE.white);
      surface.segment(x + 34, y + 70, x + 52, y + 88, 3, PALETTE.white);
      surface.segment(x + 52, y + 88, x + 78, y + 66, 3, PALETTE.white);
      break;
    }
    case "cross": {
      surface.fillRect(cx - 13, y + 16, 26, 64, PALETTE.white);
      surface.fillRect(x + 16, cy - 13, 64, 26, PALETTE.white);
      break;
    }
    case "chess": {
      const cell = 24;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const colour = (r + c) % 2 === 0 ? PALETTE.white : PALETTE.ink;
          surface.fillRect(x + c * cell, y + r * cell, cell, cell, colour);
        }
      }
      break;
    }
    case "lock": {
      surface.ring(cx, y + 34, 16, 6, PALETTE.white);
      surface.fillRect(x + 22, y + 44, 52, 38, PALETTE.white);
      surface.disc(cx, y + 62, 7, accent);
      surface.fillRect(cx - 3, y + 62, 6, 12, accent);
      break;
    }
  }
}

function drawGlobe(surface: Surface, x: number, y: number, radius: number): void {
  surface.disc(x, y, radius, PALETTE.sky);
  surface.ring(x, y, radius, 4, PALETTE.ink);
  // Blocky land masses, drawn as small rectangles.
  const land: Array<[number, number, number, number]> = [
    [-36, -18, 22, 14],
    [-28, -4, 18, 16],
    [2, -22, 20, 12],
    [6, 6, 24, 14],
    [-34, 18, 14, 10],
  ];
  for (const [dx, dy, w, h] of land) {
    surface.fillRect(x + dx, y + dy, w, h, PALETTE.leaf);
  }
}

// ---- page layout ----
function renderHeader(surface: Surface): void {
  surface.fillRect(MARGIN, MARGIN, CONTENT_W, 128, PALETTE.ink);
  drawGlobe(surface, 92, 88, 44);
  surface.drawText(158, 44, "WORLD NEWS", 7, PALETTE.paper);
  surface.drawText(158, 108, "SUNDAY 29 NOVEMBER 2026", 3, PALETTE.amber);
  surface.drawText(848, 52, "6 STORIES", 2, PALETTE.amber);
  surface.drawText(848, 78, "ONE DAY", 2, PALETTE.paper);
  surface.drawText(848, 104, "DATE CHECKED", 2, PALETTE.amber);
  surface.fillRect(MARGIN, 152, CONTENT_W, 6, PALETTE.amber);
}

function renderLead(surface: Surface): void {
  const lx = MARGIN;
  const ly = 172;
  surface.fillRect(lx, ly, CONTENT_W, 168, PALETTE.white);
  surface.frame(lx, ly, CONTENT_W, 168, 3, PALETTE.ink);
  surface.fillRect(lx, ly, 12, 168, PALETTE.teal);
  surface.drawText(lx + 32, ly + 16, LEAD_REGION, 2, PALETTE.teal);
  surface.drawText(lx + 32, ly + 44, LEAD_HEADLINE, 4, PALETTE.ink);
  const leadLines = wrapText(LEAD_BODY, 2, 660);
  surface.drawTextBlock(lx + 32, ly + 92, leadLines, 2, PALETTE.ink, 4);
  // Seat bars: KMT 11 / DPP 10 / IND 1, scaled to the largest party.
  const barX = 776;
  SEAT_BARS.forEach((bar, i) => {
    const barY = ly + 30 + i * 36;
    surface.drawText(barX, barY, bar.label, 2, PALETTE.ink);
    const barW = Math.round((bar.seats / SEAT_MAX) * 108);
    surface.fillRect(barX + 84, barY + 2, barW, 12, bar.colour);
  });
  surface.drawText(barX, ly + 30 + SEAT_BARS.length * 36 + 2, "MAYORS", 2, PALETTE.grey);
}

function renderStoryRows(surface: Surface): void {
  let rowY = 356;
  for (const story of STORIES) {
    surface.fillRect(MARGIN, rowY, CONTENT_W, 118, PALETTE.white);
    surface.frame(MARGIN, rowY, CONTENT_W, 118, 3, PALETTE.ink);
    surface.fillRect(MARGIN, rowY, 12, 118, story.accent);
    drawIcon(surface, 44, rowY + 11, story.icon, story.accent);
    const textX = 164;
    surface.drawText(textX, rowY + 12, story.region, 2, story.accent);
    surface.drawText(textX, rowY + 36, story.headline, 3, PALETTE.ink);
    const bodyLines = wrapText(story.body, 2, CONTENT_W - (textX - MARGIN) - MARGIN);
    surface.drawTextBlock(textX, rowY + 70, bodyLines.slice(0, 2), 2, PALETTE.ink, 4);
    rowY += 126;
  }
}

function renderFooter(surface: Surface): void {
  surface.fillRect(MARGIN, 986, CONTENT_W, 6, PALETTE.ink);
  surface.drawText(MARGIN, 1000, FOOTER_TEXT, 2, PALETTE.ink);
}

function render(): Surface {
  const surface = new Surface(IMG_W, IMG_H);
  surface.fillAll(PALETTE.paper);
  renderHeader(surface);
  renderLead(surface);
  renderStoryRows(surface);
  renderFooter(surface);
  return surface;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const png = encodePng(render());
  const outPath = join(outDir, "entry.png");
  writeFileSync(outPath, png);
  if (png.length > 1048576) {
    console.error(`picture cap: entry.png is ${png.length} bytes (max 1048576)`);
  }
  console.log(`wrote ${outPath} (${png.length} bytes, 1024x1024)`);
}

main();
