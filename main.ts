// news-image-20261129 — "The World in One Image"
// A vertical newspaper front page summing up 29 November 2026 in one image.
// Written from scratch. Node 22 stdlib only. Deterministic: no clock, no random.
// Output: entry.png, 1024 x 1024, RGB, under 1 MiB.

import * as fs from "node:fs";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];
const PAPER: RGB = [247, 241, 227];
const CREAM: RGB = [255, 252, 244];
const INK: RGB = [26, 26, 26];
const RED: RGB = [179, 38, 30];
const BLUE: RGB = [29, 78, 137];
const GREY: RGB = [122, 118, 110];
const WHITE: RGB = [255, 255, 255];

// ---------------------------------------------------------------------------
// 5x7 pixel font, drawn by hand. Uppercase letters, digits and punctuation.
// Each glyph is 7 rows of 5 cells; "#" is on, "." is off.
// ---------------------------------------------------------------------------
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["###..", "#..#.", "#...#", "#...#", "#...#", "#..#.", "###.."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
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
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".....", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".....", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "'": ["..#..", "..#..", "..#..", ".....", ".....", ".....", "....."],
  "/": ["....#", "....#", "...#.", "...#.", "..#..", "..#..", ".#..."],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.##.", "#..##"],
  "&": [".###.", "#...#", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
};

// ---------------------------------------------------------------------------
// Canvas: an RGB pixel buffer with small drawing helpers.
// ---------------------------------------------------------------------------
class Canvas {
  buf: Buffer;
  w: number;
  h: number;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.buf = Buffer.alloc(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }
  px(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) this.px(i, j, c);
    }
  }
  hLine(x: number, y: number, w: number, c: RGB): void {
    this.fillRect(x, y, w, 1, c);
  }
  vLine(x: number, y: number, h: number, c: RGB): void {
    this.fillRect(x, y, 1, h, c);
  }
  outline(x: number, y: number, w: number, h: number, c: RGB): void {
    this.hLine(x, y, w, c);
    this.hLine(x, y + h - 1, w, c);
    this.vLine(x, y, h, c);
    this.vLine(x + w - 1, y, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 0 : i / steps;
      this.px(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), c);
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        if (i * i + j * j <= r * r) this.px(cx + i, cy + j, c);
      }
    }
  }
  triangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: RGB): void {
    const minX = Math.min(x1, x2, x3);
    const maxX = Math.max(x1, x2, x3);
    const minY = Math.min(y1, y2, y3);
    const maxY = Math.max(y1, y2, y3);
    const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const a = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d;
        const b = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d;
        if (a >= 0 && b >= 0 && 1 - a - b >= 0) this.px(x, y, c);
      }
    }
  }
  textWidth(text: string, s: number): number {
    if (text.length === 0) return 0;
    return text.length * 6 * s - s;
  }
  drawText(x: number, y: number, text: string, s: number, c: RGB): number {
    let cx = x;
    for (const ch of text) {
      const g = FONT[ch] ?? FONT["?"];
      for (let r = 0; r < 7; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r][col] === "#") this.fillRect(cx + col * s, y + r * s, s, s, c);
        }
      }
      cx += 6 * s;
    }
    return cx - s - x;
  }
  drawTextCentred(cx: number, y: number, text: string, s: number, c: RGB): void {
    const w = this.textWidth(text, s);
    this.drawText(cx - Math.floor(w / 2), y, text, s, c);
  }
}

function wrapText(cv: Canvas, text: string, maxW: number, s: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const test = cur === "" ? word : cur + " " + word;
    if (cv.textWidth(test, s) <= maxW || cur === "") {
      cur = test;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// Small pictogram markers, one per story. Simple shapes, no clip art.
// ---------------------------------------------------------------------------
function drawIcon(cv: Canvas, kind: string, x: number, y: number, s: number, c: RGB): void {
  if (kind === "vote") {
    cv.disc(x + Math.floor(s / 2), y + Math.floor(s / 2), Math.floor(s / 2), c);
    const cx = x + Math.floor(s / 2);
    const cy = y + Math.floor(s / 2);
    cv.line(cx - 8, cy, cx - 2, cy + 6, WHITE);
    cv.line(cx - 2, cy + 6, cx + 9, cy - 7, WHITE);
    cv.line(cx - 8, cy + 1, cx - 2, cy + 7, WHITE);
    cv.line(cx - 2, cy + 7, cx + 9, cy - 6, WHITE);
  } else if (kind === "blast") {
    cv.triangle(x + Math.floor(s / 2), y, x + s, y + s, x, y + s, c);
    cv.drawText(x + Math.floor(s / 2) - 3, y + Math.floor(s / 2) - 2, "!", 1, WHITE);
  } else if (kind === "quake") {
    for (let i = 0; i <= s; i++) {
      const yy = y + Math.floor(s / 2) + Math.round(Math.sin(i / 5) * (s / 6));
      cv.fillRect(x + i, yy - 1, 2, 3, c);
    }
  } else if (kind === "cross") {
    cv.fillRect(x + Math.floor(s / 3), y, Math.floor(s / 3), s, c);
    cv.fillRect(x, y + Math.floor(s / 3), s, Math.floor(s / 3), c);
  } else if (kind === "chess") {
    const cell = 4;
    cv.outline(x, y, 32, 32, INK);
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        if ((r + col) % 2 === 0) cv.fillRect(x + col * cell, y + r * cell, cell, cell, INK);
      }
    }
  } else if (kind === "rumour") {
    cv.disc(x + Math.floor(s / 2), y + Math.floor(s / 2), Math.floor(s / 2), c);
    cv.drawText(x + Math.floor(s / 2) - 3, y + Math.floor(s / 2) - 7, "?", 2, WHITE);
  }
}

// ---------------------------------------------------------------------------
// One story card: icon + kicker on the top row, wrapped headline, wrapped body.
// ---------------------------------------------------------------------------
function card(
  cv: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: RGB,
  kicker: string,
  headline: string,
  body: string,
  icon: string,
): void {
  cv.fillRect(x, y, w, h, CREAM);
  cv.outline(x, y, w, h, INK);
  cv.fillRect(x, y, w, 6, accent);
  drawIcon(cv, icon, x + 16, y + 16, 30, accent);
  cv.drawText(x + 58, y + 24, kicker, 2, accent);
  const headLines = wrapText(cv, headline, w - 32, 3);
  let ty = y + 58;
  for (const ln of headLines) {
    cv.drawText(x + 16, ty, ln, 3, INK);
    ty += 27;
  }
  ty += 8;
  const bodyLines = wrapText(cv, body, w - 32, 2);
  for (const ln of bodyLines) {
    cv.drawText(x + 16, ty, ln, 2, INK);
    ty += 19;
  }
}

// ---------------------------------------------------------------------------
// Minimal PNG writer: CRC32, IHDR / IDAT / IEND, zlib deflate of raw scanlines.
// ---------------------------------------------------------------------------
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE.push(c >>> 0);
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crc]);
}
function writePng(cv: Canvas, path: string): void {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(cv.w, 0);
  ihdr.writeUInt32BE(cv.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(cv.h * (1 + cv.w * 3));
  for (let y = 0; y < cv.h; y++) {
    raw[y * (1 + cv.w * 3)] = 0; // filter: none
    cv.buf.copy(raw, y * (1 + cv.w * 3) + 1, y * cv.w * 3, (y + 1) * cv.w * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
  fs.writeFileSync(path, png);
}

// ---------------------------------------------------------------------------
// Page layout — a newspaper front page, top to bottom.
// ---------------------------------------------------------------------------
function buildPage(): Canvas {
  const cv = new Canvas(W, H, PAPER);
  const MX = 36; // side margin
  const RW = W - MX * 2; // 952

  // Masthead.
  cv.drawTextCentred(Math.floor(W / 2), 40, "THE WORLD IN ONE IMAGE", 5, INK);
  cv.drawTextCentred(Math.floor(W / 2), 92, "SATURDAY 29 NOVEMBER 2026", 2, INK);
  const badge = "DATE CHECKED";
  const badgeW = cv.textWidth(badge, 2) + 24;
  const badgeX = Math.floor((W - badgeW) / 2);
  cv.fillRect(badgeX, 114, badgeW, 22, RED);
  cv.drawText(badgeX + 12, 119, badge, 2, WHITE);
  cv.hLine(MX, 144, RW, INK);
  cv.hLine(MX, 150, RW, INK);

  // Lead story: Taiwan referendum, with a yes/no bar chart.
  cv.drawText(MX, 170, "TAIWAN - REFERENDUM", 2, RED);
  cv.drawText(MX, 196, "NUCLEAR POWER", 4, INK);
  cv.drawText(MX, 236, "VOTE PASSES", 4, INK);
  const leadBody =
    "TAIWAN VOTERS BACKED RESTARTING NUCLEAR POWER: 7,434,677 YES AGAINST 4,557,768 NO, ELECTION OFFICIALS SAID.";
  const leadLines = wrapText(cv, leadBody, RW, 2);
  let ly = 284;
  for (const ln of leadLines) {
    cv.drawText(MX, ly, ln, 2, INK);
    ly += 19;
  }
  // Bars: yes 7.4m vs no 4.6m, scaled so the yes bar is 620 px wide.
  cv.drawText(MX, 336, "YES - 7,434,677 (62%)", 2, RED);
  cv.fillRect(MX, 356, 620, 20, RED);
  cv.drawText(MX, 386, "NO - 4,557,768 (38%)", 2, BLUE);
  cv.fillRect(MX, 406, 385, 20, BLUE);
  cv.hLine(MX, 448, RW, INK);

  // Two-column story grid.
  const colW = 452;
  const leftX = MX;
  const rightX = MX + colW + 48;
  card(
    cv,
    leftX,
    470,
    colW,
    226,
    RED,
    "AFGHANISTAN - KUNAR",
    "BLAST KILLS 10, INJURES 110",
    "A BLAST IN KUNAR PROVINCE KILLED 10 PEOPLE AND INJURED 110, OFFICIALS SAID.",
    "blast",
  );
  card(
    cv,
    leftX,
    708,
    colW,
    224,
    BLUE,
    "USA - CALIFORNIA",
    "M5.0 QUAKE SHAKES LA",
    "A MAGNITUDE 5.0 EARTHQUAKE STRUCK NEAR LOS ANGELES, CALIFORNIA.",
    "quake",
  );
  card(
    cv,
    rightX,
    470,
    colW,
    148,
    RED,
    "GAZA - AID",
    "MSF: 17 STAFF AFFECTED",
    "MSF REPORTED 17 STAFF MEMBERS AFFECTED IN GAZA.",
    "cross",
  );
  card(
    cv,
    rightX,
    629,
    colW,
    148,
    INK,
    "CHESS - WORLD TITLE",
    "GUKESH AND SINDAROV 2-2",
    "GUKESH AND CHALLENGER SINDAROV ARE LEVEL AT 2-2.",
    "chess",
  );
  card(
    cv,
    rightX,
    788,
    colW,
    144,
    GREY,
    "TECH - RUMOURED",
    "AI CRYPTO RUMOUR",
    "UNVERIFIED AI-CRYPTO REPORTS SPREAD ONLINE. RUMOURED ONLY.",
    "rumour",
  );

  // Footer.
  cv.hLine(MX, 950, RW, INK);
  cv.drawTextCentred(
    Math.floor(W / 2),
    966,
    "6 STORIES - 29 NOV 2026 - SOURCES: OFFICIAL STATEMENTS AND NEWS WIRES",
    2,
    INK,
  );
  return cv;
}

function resolveOutputDir(): string {
  // The make.fun runner runs in a fresh container with a READ-ONLY repo dir
  // and a writable /output: the program must write entry.png there, or the
  // write throws and the run fails. Locally the cwd is writable, so fall
  // back to it. Order: env override, then /output if it exists (or can be
  // created), then the current directory.
  const env = process.env.MAKEFUN_OUTPUT_DIR;
  if (env) return env;
  // Only use /output when the runner already provides it; do not create it
  // locally, or a plain local run would stop writing ./entry.png.
  try {
    if (fs.existsSync("/output")) {
      fs.accessSync("/output", fs.constants.W_OK);
      return "/output";
    }
  } catch {
    // fall through to the current directory
  }
  return ".";
}

function main(): void {
  const page = buildPage();
  const outDir = resolveOutputDir();
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = `${outDir.replace(/\/$/, "")}/entry.png`;
  writePng(page, outPath);
  const size = fs.statSync(outPath).size;
  console.log(`wrote ${outPath} ${W}x${H} ${size} bytes`);
}

main();
