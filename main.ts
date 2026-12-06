// The World in One Day — Sunday 6 December 2026
// make.fun news-image-20261206 entry.
// Node 22 stdlib only. No network, no randomness, no Date.
// Renders a one-page newspaper front page to a 1024x1024 PNG.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];
const PAPER: RGB = [248, 244, 233];
const INK: RGB = [20, 20, 20];
const RED: RGB = [163, 22, 33];
const NAVY: RGB = [19, 34, 56];
const NAVY_DARK: RGB = [12, 22, 38];
const GOLD: RGB = [201, 162, 39];
const GREY: RGB = [96, 92, 82];
const WHITE: RGB = [255, 255, 255];
const RULE: RGB = [180, 174, 160];

// ---------------------------------------------------------------- canvas

const canvas = new Uint8Array(W * H * 3);

function fillPaper(): void {
  for (let i = 0; i < W * H; i++) {
    canvas[i * 3] = PAPER[0];
    canvas[i * 3 + 1] = PAPER[1];
    canvas[i * 3 + 2] = PAPER[2];
  }
}

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  canvas[i] = c[0];
  canvas[i + 1] = c[1];
  canvas[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      canvas[i] = c[0];
      canvas[i + 1] = c[1];
      canvas[i + 2] = c[2];
    }
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    fillRect(cx - dx, cy + dy, dx * 2 + 1, 1, c);
  }
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph is 7 rows of 5 cells; '#' is ink, '.' is blank.

const FONT: Record<string, string[]> = {
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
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
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
  $: ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.##.", "#..##"],
  "&": [".##..", "#..#.", "#..#.", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "=": [".....", ".....", ".###.", ".....", ".###.", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
  "•": [".....", ".....", ".##..", ".##..", ".....", ".....", "....."],
};

function normaliseChar(ch: string): string {
  if (ch === "—" || ch === "–") return "-";
  if (ch === "·") return "•";
  if (ch === "’" || ch === "‘") return "'";
  if (ch === "“" || ch === "”") return '"';
  if (ch === "…") return ".";
  const up = ch.toUpperCase();
  return FONT[up] ? up : " ";
}

function drawChar(ch: string, x: number, y: number, scale: number, c: RGB): void {
  const glyph = FONT[normaliseChar(ch)];
  if (!glyph) return;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      if (glyph[row][col] === "#") {
        fillRect(x + col * scale, y + row * scale, scale, scale, c);
      }
    }
  }
}

function textWidth(s: string, scale: number): number {
  const chars = [...s];
  if (chars.length === 0) return 0;
  return chars.length * 6 * scale - scale;
}

function drawText(
  s: string,
  x: number,
  y: number,
  scale: number,
  c: RGB,
  align: "left" | "center" = "left",
): void {
  let startX = x;
  if (align === "center") startX = x - Math.floor(textWidth(s, scale) / 2);
  let cx = startX;
  for (const ch of s) {
    drawChar(ch, cx, y, scale, c);
    cx += 6 * scale;
  }
}

function wrapText(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const trial = line === "" ? word : line + " " + word;
    if (textWidth(trial, scale) <= maxWidth || line === "") {
      line = trial;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== "") lines.push(line);
  return lines;
}

function drawParagraph(
  s: string,
  x: number,
  y: number,
  maxWidth: number,
  scale: number,
  c: RGB,
  lineHeight: number,
): number {
  const lines = wrapText(s, maxWidth, scale);
  lines.forEach((line, i) => drawText(line, x, y + i * lineHeight, scale, c));
  return y + lines.length * lineHeight;
}

// ---------------------------------------------------------------- PNG encode

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(canvas.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- page layout

const MARGIN = 28;
const CONTENT_W = W - MARGIN * 2; // 968

function drawMasthead(): void {
  drawText("THE WORLD IN ONE DAY", 512, 32, 6, INK, "center");
  fillRect(MARGIN, 88, CONTENT_W, 3, INK);
  fillRect(MARGIN, 94, CONTENT_W, 1, INK);
  drawText("SUNDAY 6 DECEMBER 2026", 512, 106, 3, RED, "center");
  drawText("SEVEN STORIES FROM AROUND THE WORLD", 512, 134, 2, GREY, "center");
}

function drawLead(): void {
  const y = 160;
  // Kicker
  fillRect(MARGIN, y + 2, 9, 9, RED);
  drawText("LEAD STORY", MARGIN + 15, y, 2, RED);
  // Headline, two lines — large enough to read at ~300px
  drawText("FIRING SQUAD", MARGIN, y + 34, 6, INK);
  drawText("AT FORT HOOD", MARGIN, y + 84, 6, INK);
  // Body
  drawParagraph(
    "US military executes Fort Hood shooter Nidal Hasan by firing squad. " +
      "The first US military execution by firing squad since 1961.",
    MARGIN,
    y + 140,
    560,
    2,
    INK,
    18,
  );
  // Fact line
  fillRect(MARGIN, y + 246, 568, 1, RULE);
  drawText("REPORTED ON 6 DECEMBER 2026", MARGIN, y + 258, 2, GREY);
  // Pull stat — fills the lead column down to the divider
  drawText("FIRST SINCE 1961", MARGIN, y + 292, 4, RED);

  // Illustration: dawn over Fort Hood — sun, horizon, five posts.
  const px = 624;
  const py = 160;
  const pw = 372;
  const ph = 320;
  fillRect(px, py, pw, ph, NAVY);
  // Stars (fixed positions, no randomness)
  const stars: [number, number][] = [
    [656, 186], [700, 208], [946, 182], [912, 226], [684, 258],
    [968, 240], [646, 300], [928, 292],
  ];
  for (const [sx, sy] of stars) fillRect(sx, sy, 3, 3, WHITE);
  // Sun — fully clear of the horizon, a dawn disc
  fillCircle(810, 278, 52, GOLD);
  fillCircle(810, 278, 40, [224, 186, 74]);
  // Horizon + ground
  fillRect(px + 16, 344, pw - 32, 4, GOLD);
  fillRect(px, 348, pw, ph - 188, NAVY_DARK);
  // Five posts
  const postX = [668, 724, 780, 836, 892];
  for (const bx of postX) fillRect(bx, 360, 12, 88, WHITE);
  // Caption
  drawText("FORT HOOD, TEXAS", 810, 456, 2, WHITE, "center");
}

interface Brief {
  kicker: string;
  body: string;
}

const BRIEFS: Brief[] = [
  {
    kicker: "CHINA'S SATELLITE SHOT",
    body: "Reuters: China tested a satellite-based missile interception in late October, firing a projectile from orbit.",
  },
  {
    kicker: "EIGHT DEAD AT PAKISTAN MINE",
    body: "Militants attack a Barrick gold mine in Balochistan; eight killed, including three foreign nationals. Hostages slain.",
  },
  {
    kicker: "TUNNEL FIRE KILLS 26",
    body: "A blaze in an expressway tunnel in eastern China kills 26 people.",
  },
  {
    kicker: "BITCOIN BELOW $42,000",
    body: "Bitcoin falls below $42,000 for the first time in three years.",
  },
  {
    kicker: "600,000 RUSSIANS KILLED",
    body: "The UK spy chief says over 600,000 Russian troops have been killed in Ukraine, and accuses Russia of sabotage, assassinations and cyber attacks.",
  },
  {
    kicker: "HOUTHIS THREATEN RIYADH",
    body: "The Saudi-led coalition launches a response as Houthis threaten Riyadh and claim strikes on Jeddah port.",
  },
];

function drawBriefs(): void {
  const colX = [MARGIN, 520];
  const colW = 476;
  const rowY = [514, 642, 770];
  for (let i = 0; i < BRIEFS.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = colX[col];
    const y = rowY[row];
    fillRect(x, y + 2, 9, 9, RED);
    drawText(BRIEFS[i].kicker, x + 15, y, 2, RED);
    drawParagraph(BRIEFS[i].body, x, y + 22, colW, 2, INK, 18);
  }
  // Dividers
  fillRect(508, 514, 2, 368, RULE);
  fillRect(MARGIN, 634, CONTENT_W, 1, RULE);
  fillRect(MARGIN, 762, CONTENT_W, 1, RULE);
}

function drawBottomStrip(): void {
  fillRect(MARGIN, 912, CONTENT_W, 72, NAVY);
  drawText("THE DAY IN NUMBERS", 512, 924, 2, WHITE, "center");
  drawText(
    "26 DEAD \u00b7 8 DEAD \u00b7 $42,000 \u00b7 600,000 \u00b7 FIRST SINCE 1961",
    512,
    950,
    2,
    GOLD,
    "center",
  );
}

function render(): Buffer {
  fillPaper();
  drawMasthead();
  drawLead();
  fillRect(MARGIN, 500, CONTENT_W, 2, INK);
  drawBriefs();
  drawBottomStrip();
  drawText("SUNDAY 6 DECEMBER 2026", 512, 996, 1, GREY, "center");
  return encodePNG();
}

// ---------------------------------------------------------------- main

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "./out";
fs.mkdirSync(outDir, { recursive: true });
const png = render();
const outPath = path.join(outDir, "entry.png");
fs.writeFileSync(outPath, png);
console.log(`wrote ${outPath} (${png.length} bytes)`);
