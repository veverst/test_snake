import { COLS, ROWS, DIRS, GOLDEN_TTL } from "./core";
import type { Dir, Difficulty, Phase, Vec } from "./core";

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number; // 1 → 0
  maxMs: number;
  size: number;
  color: string;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  life: number; // 1 → 0
  color: string;
}

export interface Scene {
  diffId: Difficulty;
  wallsKill: boolean;
  phase: Phase;
  win: boolean;
  dir: Dir;
  snake: Vec[];
  prevSnake: Vec[];
  food: Vec;
  golden: { pos: Vec; ttl: number } | null;
  score: number;
  foods: number;
  interval: number;
  baseInterval: number;
  minInterval: number;
  pendingGrow: number;
  particles: Particle[];
  floaters: Floater[];
  shake: number;
  flash: number;
  flashColor: string;
  size: number; // css px
}

const HEAD = "#d8f66b";
const MID = "#5bd97e";
const TAIL = "#158a52";
const OUTLINE = "#052818";

function hexLerp(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

function bodyColor(tt: number): string {
  return tt < 0.5 ? hexLerp(HEAD, MID, tt * 2) : hexLerp(MID, TAIL, (tt - 0.5) * 2);
}

export function renderScene(
  ctx: CanvasRenderingContext2D,
  sc: Scene,
  t: number,
  interp: number,
  dpr: number
): void {
  const W = sc.size;
  if (!W) return;
  const c = W / COLS;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, W);
  ctx.save();
  if (sc.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * sc.shake, (Math.random() - 0.5) * sc.shake);
  }

  /* board */
  ctx.fillStyle = "#0a1c14";
  ctx.fillRect(-8, -8, W + 16, W + 16);
  ctx.fillStyle = "rgba(126,240,178,0.03)";
  for (let y = 0; y < ROWS; y++) {
    for (let x = y % 2; x < COLS; x += 2) {
      ctx.fillRect(x * c, y * c, c, c);
    }
  }
  const glow = ctx.createRadialGradient(W / 2, W / 2, W * 0.08, W / 2, W / 2, W * 0.72);
  glow.addColorStop(0, "rgba(126,240,178,0.065)");
  glow.addColorStop(1, "rgba(126,240,178,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, W);

  /* border tells you the wall rule */
  if (sc.wallsKill) {
    ctx.strokeStyle = "rgba(255,194,75,0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1.5, 1.5, W - 3, W - 3);
    ctx.strokeStyle = "rgba(255,194,75,0.7)";
    ctx.lineWidth = 3;
    const L = c * 0.9;
    const corners: Array<[number, number, number, number]> = [
      [2, 2, 1, 1],
      [W - 2, 2, -1, 1],
      [2, W - 2, 1, -1],
      [W - 2, W - 2, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * L, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * L);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = "rgba(126,240,178,0.32)";
    ctx.lineWidth = 2;
    ctx.setLineDash([c * 0.35, c * 0.45]);
    ctx.lineDashOffset = -t * c * 0.6;
    ctx.strokeRect(1.5, 1.5, W - 3, W - 3);
    ctx.setLineDash([]);
  }

  drawGolden(ctx, sc, t, c);
  drawFood(ctx, sc, t, c);
  drawSnake(ctx, sc, t, interp, c);
  drawParticles(ctx, sc);
  drawFloaters(ctx, sc, c);

  ctx.restore();

  if (sc.flash > 0.01) {
    ctx.globalAlpha = Math.min(1, sc.flash) * 0.38;
    ctx.fillStyle = sc.flashColor;
    ctx.fillRect(0, 0, W, W);
    ctx.globalAlpha = 1;
  }
}

function drawSnake(
  ctx: CanvasRenderingContext2D,
  sc: Scene,
  t: number,
  interp: number,
  c: number
): void {
  const n = sc.snake.length;
  if (n === 0) return;
  const tt = sc.phase === "playing" ? interp : 1;

  const pts: Vec[] = sc.snake.map((seg, i) => {
    const prev = i === 0 ? sc.prevSnake[0] ?? seg : sc.prevSnake[i - 1] ?? seg;
    let px = prev.x;
    let py = prev.y;
    if (Math.abs(seg.x - px) > 1 || Math.abs(seg.y - py) > 1) {
      px = seg.x;
      py = seg.y; // wrapped across an edge — snap instead of streaking
    }
    return {
      x: (px + (seg.x - px) * tt + 0.5) * c,
      y: (py + (seg.y - py) * tt + 0.5) * c,
    };
  });

  const widthAt = (i: number) => c * (0.74 - 0.34 * (i / Math.max(1, n - 1)));

  // outline pass
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = OUTLINE;
  for (let i = n - 1; i > 0; i--) {
    ctx.lineWidth = widthAt(i) + Math.max(2.5, c * 0.14);
    ctx.beginPath();
    ctx.moveTo(pts[i].x, pts[i].y);
    ctx.lineTo(pts[i - 1].x, pts[i - 1].y);
    ctx.stroke();
  }
  // color pass
  for (let i = n - 1; i > 0; i--) {
    ctx.strokeStyle = bodyColor(i / Math.max(1, n - 1));
    ctx.lineWidth = widthAt(i);
    ctx.beginPath();
    ctx.moveTo(pts[i].x, pts[i].y);
    ctx.lineTo(pts[i - 1].x, pts[i - 1].y);
    ctx.stroke();
  }

  /* head */
  const h = pts[0];
  const d = DIRS[sc.dir];
  const p = { x: -d.y, y: d.x };
  const hr = c * 0.47;

  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(h.x, h.y, hr + Math.max(1.5, c * 0.07), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HEAD;
  ctx.beginPath();
  ctx.arc(h.x, h.y, hr, 0, Math.PI * 2);
  ctx.fill();

  // tongue flick
  if (sc.phase !== "over" && t % 2.6 < 0.22) {
    ctx.strokeStyle = "#ff5c4d";
    ctx.lineWidth = Math.max(1.5, c * 0.07);
    const mx = h.x + d.x * hr * 0.85;
    const my = h.y + d.y * hr * 0.85;
    const tx = h.x + d.x * (hr + c * 0.34);
    const ty = h.y + d.y * (hr + c * 0.34);
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(tx, ty);
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + (p.x + d.x) * c * 0.1, ty + (p.y + d.y) * c * 0.1);
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + (-p.x + d.x) * c * 0.1, ty + (-p.y + d.y) * c * 0.1);
    ctx.stroke();
  }

  // eyes (X eyes when dead)
  const eOff = c * 0.17;
  const eFwd = c * 0.13;
  const eR = c * 0.115;
  for (const s of [1, -1]) {
    const ex = h.x + d.x * eFwd + p.x * eOff * s;
    const ey = h.y + d.y * eFwd + p.y * eOff * s;
    if (sc.phase === "over") {
      ctx.strokeStyle = "#0a3b25";
      ctx.lineWidth = Math.max(1.5, c * 0.06);
      const k = eR * 0.85;
      ctx.beginPath();
      ctx.moveTo(ex - k, ey - k);
      ctx.lineTo(ex + k, ey + k);
      ctx.moveTo(ex + k, ey - k);
      ctx.lineTo(ex - k, ey + k);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#f4ffe8";
      ctx.beginPath();
      ctx.arc(ex, ey, eR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#07271a";
      ctx.beginPath();
      ctx.arc(ex + d.x * c * 0.045, ey + d.y * c * 0.045, eR * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFood(ctx: CanvasRenderingContext2D, sc: Scene, t: number, c: number): void {
  const fx = (sc.food.x + 0.5) * c;
  const fy = (sc.food.y + 0.5) * c;
  const pulse = 1 + 0.09 * Math.sin(t * 5.6);
  const r = c * 0.33 * pulse;

  const halo = ctx.createRadialGradient(fx, fy, r * 0.3, fx, fy, r * 2.6);
  halo.addColorStop(0, "rgba(255,107,94,0.3)");
  halo.addColorStop(1, "rgba(255,107,94,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(fx, fy, r * 2.6, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createRadialGradient(fx - r * 0.35, fy - r * 0.4, r * 0.15, fx, fy, r);
  body.addColorStop(0, "#ffb09b");
  body.addColorStop(0.55, "#ff6b5e");
  body.addColorStop(1, "#c92c1d");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(fx, fy, r, 0, Math.PI * 2);
  ctx.fill();

  // leaf
  ctx.fillStyle = "#7ef0b2";
  ctx.save();
  ctx.translate(fx + r * 0.25, fy - r * 0.95);
  ctx.rotate(-0.7);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.38, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // shine
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.arc(fx - r * 0.35, fy - r * 0.38, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function drawGolden(ctx: CanvasRenderingContext2D, sc: Scene, t: number, c: number): void {
  if (!sc.golden) return;
  const gx = (sc.golden.pos.x + 0.5) * c;
  const gy = (sc.golden.pos.y + 0.5) * c + Math.sin(t * 3.1) * c * 0.05;
  const r = c * 0.34;

  const halo = ctx.createRadialGradient(gx, gy, r * 0.2, gx, gy, r * 2.8);
  halo.addColorStop(0, "rgba(255,210,63,0.34)");
  halo.addColorStop(1, "rgba(255,210,63,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(gx, gy, r * 2.8, 0, Math.PI * 2);
  ctx.fill();

  // countdown ring
  ctx.strokeStyle = "rgba(255,210,63,0.85)";
  ctx.lineWidth = Math.max(2, c * 0.08);
  ctx.beginPath();
  ctx.arc(gx, gy, c * 0.55, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * sc.golden.ttl) / GOLDEN_TTL);
  ctx.stroke();

  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(t * 2.1);
  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, "#fff3b0");
  grad.addColorStop(1, "#f5a623");
  ctx.fillStyle = grad;
  ctx.strokeStyle = "#8a5a00";
  ctx.lineWidth = Math.max(1.5, c * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.25, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, sc: Scene): void {
  for (const p of sc.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx: CanvasRenderingContext2D, sc: Scene, c: number): void {
  if (sc.floaters.length === 0) return;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.max(9, c * 0.42)}px "Press Start 2P", monospace`;
  for (const f of sc.floaters) {
    const fy = (f.y + 0.5) * c - (1 - f.life) * c * 1.25;
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(6,17,13,0.9)";
    ctx.strokeText(f.text, (f.x + 0.5) * c, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, (f.x + 0.5) * c, fy);
  }
  ctx.globalAlpha = 1;
}
