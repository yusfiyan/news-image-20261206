// THE WORLD IN ONE DAY - Sunday 6 December 2026
// A one-page newspaper front page, drawn pixel by pixel.
// Node 22 standard library only: no network, no randomness, no clock.
// Writes exactly one 1024x1024 PNG to $MAKEFUN_OUTPUT_DIR/entry.png.
// Two runs produce byte-identical output.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];
const PAPER: RGB = [250, 246, 236];
const INK: RGB = [24, 24, 24];
const NAVY: RGB = [18, 38, 74];
const RED: RGB = [178, 34, 28];
const GOLD: RGB = [176, 124, 32];
const SKY: RGB = [233, 238, 243];
const STEEL: RGB = [47, 107, 143];
const STEEL2: RGB = [62, 124, 166];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [96, 96, 90];

const px = new Uint8Array(W * H * 3);

function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
  }
}

function hline(x: number, y: number, w: number, t: number, c: RGB): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, t: number, c: RGB): void {
  rect(x, y, t, h, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPx(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) setPx(cx + x, cy + y, c);
  }
}

function discClip(cx: number, cy: number, r: number, c: RGB, x0: number, y0: number, x1: number, y1: number): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) {
      const xx = cx + x;
      const yy = cy + y;
      if (xx >= x0 && xx <= x1 && yy >= y0 && yy <= y1) setPx(xx, yy, c);
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 1) {
    const t = (a * Math.PI) / 180;
    setPx(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}

function dashedLine(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    if (Math.floor(i / 6) % 2 === 0) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      setPx(x, y, c);
    }
  }
}

function dashedEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  let px0 = -1;
  let py0 = -1;
  for (let a = 0; a <= 360; a += 2) {
    const t = (a * Math.PI) / 180;
    const x = Math.round(cx + rx * Math.cos(t));
    const y = Math.round(cy + ry * Math.sin(t));
    if (px0 >= 0 && Math.floor(a / 12) % 2 === 0) line(px0, py0, x, y, c);
    px0 = x;
    py0 = y;
  }
}

function star(cx: number, cy: number, r1: number, r2: number, c: RGB): void {
  for (let a = 0; a < 360; a += 15) {
    const t = (a * Math.PI) / 180;
    const r = a % 30 === 0 ? r2 : r1;
    line(cx, cy, Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
  disc(cx, cy, 4, c);
}

// ---- 5x7 bitmap font, one row per string, "1" = ink ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "11001", "10001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "00100", "00100", "00100"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "01100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "01100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "·": ["00000", "00000", "01100", "01100", "00000", "00000", "00000"],
  "/": ["00001", "00001", "00010", "00100", "01000", "10000", "10000"],
  "(": ["00010", "00100", "00100", "00100", "00100", "00100", "00010"],
  ")": ["01000", "00100", "00100", "00100", "00100", "00100", "01000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "10110", "10011"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "'": ["00100", "00100", "00100", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
};

function textWidth(s: string, sc: number): number {
  let w = 0;
  for (const _ch of s) w += 6 * sc;
  return w - sc;
}

function drawChar(x: number, y: number, ch: string, sc: number, c: RGB): void {
  const g = FONT[ch] ?? FONT[" "];
  for (let r = 0; r < 7; r++) {
    const row = g[r];
    for (let col = 0; col < 5; col++) {
      if (row[col] === "1") rect(x + col * sc, y + r * sc, sc, sc, c);
    }
  }
}

function drawText(x: number, y: number, s: string, sc: number, c: RGB): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    drawChar(cx, y, ch, sc, c);
    cx += 6 * sc;
  }
}

function drawTextC(x: number, y: number, s: string, sc: number, c: RGB): void {
  drawText(x - Math.floor(textWidth(s, sc) / 2), y, s, sc, c);
}

function wrap(s: string, maxW: number, sc: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (textWidth(t, sc) <= maxW) {
      cur = t;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- hand-rolled PNG encoder (8-bit RGB, filter 0) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---- the seven stories of Sunday 6 December 2026 ----
const LEAD_HEAD = "CHINA'S SATELLITE SHOT";
const LEAD_BODY =
  "Reuters reports China tested a satellite-based missile interception in late October, firing a projectile from a satellite in orbit.";

const BRIEFS: { h: string; b: string }[] = [
  {
    h: "FIRING SQUAD AT FORT HOOD",
    b: "US military executes Fort Hood shooter Nidal Hasan by firing squad, the first since 1961.",
  },
  {
    h: "EIGHT DEAD AT PAKISTAN MINE",
    b: "Militants attack a Barrick gold mine in Balochistan; eight killed, three of them foreign nationals.",
  },
  {
    h: "TUNNEL FIRE KILLS 26",
    b: "A blaze in an expressway tunnel in eastern China kills 26 people.",
  },
  {
    h: "BITCOIN BELOW $42,000",
    b: "Bitcoin falls below $42,000 for the first time in three years.",
  },
  {
    h: "600,000 RUSSIANS KILLED",
    b: "UK spy chief: over 600,000 Russian troops killed in Ukraine; Russia accused of sabotage and cyber attacks.",
  },
  {
    h: "HOUTHIS THREATEN RIYADH",
    b: "Saudi-led coalition responds as Houthis threaten Riyadh and claim strikes on Jeddah port.",
  },
];

function drawLeadDiagram(): void {
  // Orbital-diagram panel: x 616..988, y 168..448.
  rect(616, 168, 372, 280, SKY);
  hline(616, 168, 372, 3, NAVY);
  hline(616, 445, 372, 3, NAVY);
  vline(616, 168, 280, 3, NAVY);
  vline(985, 168, 280, 3, NAVY);
  // Earth: big disc rising from below the panel, clipped to the panel.
  discClip(802, 598, 200, STEEL, 619, 171, 985, 445);
  discClip(802, 598, 168, STEEL2, 619, 171, 985, 445);
  drawText(772, 424, "EARTH", 2, WHITE);
  // Dashed orbit ellipse.
  dashedEllipse(802, 300, 150, 86, NAVY);
  drawText(648, 396, "ORBIT", 2, GREY);
  // Intercept burst on the orbit, upper left.
  circle(739, 222, 26, GOLD);
  star(739, 222, 8, 20, RED);
  drawText(700, 180, "INTERCEPT", 2, RED);
  // Satellite on the orbit, upper right, with a dashed path to the burst.
  dashedLine(925, 251, 739, 222, RED);
  rect(890, 248, 20, 6, GOLD);
  rect(912, 245, 26, 12, NAVY);
  rect(940, 248, 20, 6, GOLD);
  drawText(856, 272, "SATELLITE", 2, NAVY);
}

function draw(): void {
  fill(PAPER);

  // ---- masthead ----
  drawTextC(512, 28, "THE WORLD IN ONE DAY", 7, NAVY);
  hline(36, 96, 952, 5, NAVY);
  drawTextC(512, 110, "SUNDAY 6 DECEMBER 2026", 4, RED);
  hline(36, 150, 952, 2, NAVY);

  // ---- lead story, left column ----
  drawText(36, 172, "LEAD STORY", 2, RED);
  rect(470, 168, 122, 24, RED);
  drawText(490, 173, "REUTERS", 2, WHITE);
  const head = wrap(LEAD_HEAD, 556, 5);
  let hy = 196;
  for (const ln of head) {
    drawText(36, hy, ln, 5, NAVY);
    hy += 41;
  }
  const body = wrap(LEAD_BODY, 556, 3);
  let by = hy + 16;
  for (const ln of body) {
    drawText(36, by, ln, 3, INK);
    by += 28;
  }

  // ---- lead illustration, right column ----
  drawLeadDiagram();

  // ---- divider ----
  hline(36, 466, 952, 2, NAVY);

  // ---- six briefs, two columns x three rows ----
  const cols = [36, 528];
  const rows = [484, 618, 752];
  BRIEFS.forEach((bf, i) => {
    const x = cols[i % 2];
    const y = rows[Math.floor(i / 2)];
    hline(x, y, 44, 4, RED);
    const hl = wrap(bf.h, 460, 3);
    let yy = y + 12;
    for (const ln of hl) {
      drawText(x, yy, ln, 3, NAVY);
      yy += 27;
    }
    const bl = wrap(bf.b, 460, 2);
    yy += 8;
    for (const ln of bl) {
      drawText(x, yy, ln, 2, INK);
      yy += 16;
    }
  });

  // ---- the day in numbers ----
  hline(36, 884, 952, 2, NAVY);
  rect(0, 896, 1024, 100, NAVY);
  drawTextC(512, 908, "THE DAY IN NUMBERS", 2, GOLD);
  drawTextC(512, 934, "26 DEAD · 8 DEAD · $42,000", 3, WHITE);
  drawTextC(512, 964, "600,000 · FIRST SINCE 1961", 3, WHITE);
}

function main(): void {
  draw();
  const out = process.env.MAKEFUN_OUTPUT_DIR;
  if (!out) throw new Error("MAKEFUN_OUTPUT_DIR is not set");
  fs.mkdirSync(out, { recursive: true });
  const png = encodePNG();
  fs.writeFileSync(path.join(out, "entry.png"), png);
}

main();
