/*
 * make-icon.cjs — генератор иконки SERPENTINE без зависимостей.
 * Рисует свернувшуюся спиралью змейку (distance-field рендер в палитре игры),
 * золотое яблоко-ромб и записывает настоящий PNG 512×512 в build/icon.png.
 *
 * Запуск:  node scripts/make-icon.cjs
 */
"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const SIZE = 512;

/* ---------- палитра игры ---------- */
const BG_A = [10, 26, 19]; // #0a1a13
const BG_B = [6, 15, 11]; //  #060f0b
const OUTLINE = [5, 40, 24]; // #052818
const TAIL = [21, 138, 82]; //  #158a52
const MID = [79, 217, 143]; //  #4fd98f
const HEAD = [216, 246, 107]; // #d8f66b
const GOLD_A = [255, 243, 176]; // #fff3b0
const GOLD_B = [245, 166, 35]; // #f5a623
const GOLD_RING = [138, 90, 0]; // #8a5a00
const TONGUE = [255, 92, 77]; // #ff5c4d
const WHITE = [244, 255, 232]; // #f4ffe8
const PUPIL = [7, 39, 26]; // #07271a
const MINT = [126, 240, 178]; // #7ef0b2

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const lerpC = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mix = (dst, src, a) => [
  lerp(dst[0], src[0], a),
  lerp(dst[1], src[1], a),
  lerp(dst[2], src[2], a),
];
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/* ---------- путь змейки: спираль, хвост снаружи, голова в центре ---------- */
const PATH = [
  [338, 402],
  [258, 408],
  [220, 366],
  [244, 322],
  [312, 314],
  [368, 272],
  [376, 200],
  [322, 146],
  [238, 132],
  [162, 172],
  [132, 254],
  [142, 332],
  [182, 372],
  [232, 366],
  [258, 322],
  [248, 278],
];

function segDist(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const len2 = abx * abx + aby * aby || 1;
  let t = ((px - ax) * abx + (py - ay) * aby) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = px - (ax + abx * t);
  const dy = py - (ay + aby * t);
  return Math.hypot(dx, dy);
}

/* длина polyline для градиента вдоль тела */
const SEG_LEN = [];
let TOTAL_LEN = 0;
for (let i = 0; i < PATH.length - 1; i++) {
  const l = Math.hypot(PATH[i + 1][0] - PATH[i][0], PATH[i + 1][1] - PATH[i][1]);
  SEG_LEN.push(l);
  TOTAL_LEN += l;
}

function bodyInfo(px, py) {
  let d = Infinity;
  let acc = 0;
  let s = 0;
  for (let i = 0; i < PATH.length - 1; i++) {
    const dd = segDist(px, py, PATH[i][0], PATH[i][1], PATH[i + 1][0], PATH[i + 1][1]);
    if (dd < d) {
      d = dd;
      s = (acc + SEG_LEN[i] / 2) / TOTAL_LEN;
    }
    acc += SEG_LEN[i];
  }
  return { d, s };
}

const head = PATH[PATH.length - 1];
const prev = PATH[PATH.length - 2];
const hd = Math.hypot(head[0] - prev[0], head[1] - prev[1]) || 1;
const DIR = [(head[0] - prev[0]) / hd, (head[1] - prev[1]) / hd];
const PERP = [-DIR[1], DIR[0]];

const eye = (side) => [
  head[0] + DIR[0] * 10 + PERP[0] * 15 * side,
  head[1] + DIR[1] * 10 + PERP[1] * 15 * side,
];
const EYES = [eye(1), eye(-1)];

const tongueSegs = (() => {
  const base = [head[0] + DIR[0] * 34, head[1] + DIR[1] * 34];
  const tip = [head[0] + DIR[0] * 66, head[1] + DIR[1] * 66];
  const fork = (side) => [tip[0] + (DIR[0] + PERP[0] * side) * 14, tip[1] + (DIR[1] + PERP[1] * side) * 14];
  return [
    [base, tip],
    [tip, fork(1)],
    [tip, fork(-1)],
  ];
})();

const APPLE = { x: 400, y: 112, r: 34 };

/* ---------- рендер ---------- */
const pixels = Buffer.alloc(SIZE * SIZE * 4);
const C = SIZE / 2;
const MAXC = Math.hypot(C, C);

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    let col = [...BG_A];

    // виньетка
    const vc = Math.hypot(x - C, y - C) / MAXC;
    col = mix(col, BG_B, smoothstep(0.35, 1, vc));

    // едва заметная «шахматная доска» поля
    if ((((x >> 5) + (y >> 5)) & 1) === 0) col = mix(col, MINT, 0.028);

    // яблоко-ромб
    {
      const dx = x - APPLE.x;
      const dy = y - APPLE.y;
      const dm = Math.abs(dx) + Math.abs(dy);
      col = mix(col, GOLD_B, clamp01((APPLE.r + 30 - dm) / 30) * 0.22); // свечение
      const covRing = smoothstep(APPLE.r + 7.7, APPLE.r + 6.3, dm);
      col = mix(col, GOLD_RING, covRing);
      const covBody = smoothstep(APPLE.r + 0.7, APPLE.r - 0.7, dm);
      if (covBody > 0) {
        const g = clamp01(0.5 + (dx + dy) / (APPLE.r * 2.4));
        col = mix(col, mix(lerpC(GOLD_A, GOLD_B, g), WHITE, 0), covBody);
      }
    }

    // змейка
    const { d, s } = bodyInfo(x + 0.5, y + 0.5);
    const r = lerp(24, 42, smoothstep(0, 0.85, s));

    const halo = clamp01((r + 30 - d) / 30) * 0.13;
    col = mix(col, MINT, halo);

    const covO = smoothstep(r + 8.7, r + 7.3, d);
    col = mix(col, OUTLINE, covO);

    const covB = smoothstep(r + 0.8, r - 0.8, d);
    if (covB > 0) {
      let body = s < 0.5 ? lerpC(TAIL, MID, s * 2) : lerpC(MID, HEAD, (s - 0.5) * 2);
      body = mix(body, HEAD, clamp01(0.28 - d / r) * 0.9); // блик вдоль хребта
      col = mix(col, body, covB);
    }

    // язык
    for (const [a, b] of tongueSegs) {
      const dt = segDist(x + 0.5, y + 0.5, a[0], a[1], b[0], b[1]);
      col = mix(col, TONGUE, smoothstep(4.4, 3, dt));
    }

    // глаза
    for (const e of EYES) {
      const de = Math.hypot(x + 0.5 - e[0], y + 0.5 - e[1]);
      col = mix(col, WHITE, smoothstep(11.7, 10.3, de));
      const dp = Math.hypot(x + 0.5 - (e[0] + DIR[0] * 3.4), y + 0.5 - (e[1] + DIR[1] * 3.4));
      col = mix(col, PUPIL, smoothstep(6.2, 5, dp));
    }

    const o = (y * SIZE + x) * 4;
    pixels[o] = Math.round(col[0]);
    pixels[o + 1] = Math.round(col[1]);
    pixels[o + 2] = Math.round(col[2]);
    pixels[o + 3] = 255;
  }
}

/* ---------- запись PNG (своими руками, zlib из Node) ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0; // фильтр: None
  pixels.copy(raw, y * (SIZE * 4 + 1) + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const outDir = path.join(__dirname, "..", "build");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "icon.png");
fs.writeFileSync(outPath, png);
console.log(`[make-icon] OK: ${path.relative(process.cwd(), outPath)} (${SIZE}x${SIZE}, ${(png.length / 1024).toFixed(1)} KB)`);
