export type Vec = { x: number; y: number };
export type Dir = "up" | "down" | "left" | "right";
export type Phase = "menu" | "playing" | "paused" | "over";
export type Difficulty = "casual" | "classic" | "blazing";
export type Bests = Record<Difficulty, number>;

export const COLS = 21;
export const ROWS = 21;

export const POINTS = 10;
export const GOLDEN_POINTS = 50;
export const GOLDEN_EVERY = 5;
export const GOLDEN_TTL = 45; // ticks before the golden orb vanishes

export interface DiffDef {
  id: Difficulty;
  label: string;
  tag: string;
  baseInterval: number; // ms per tick at start
  minInterval: number; // fastest allowed tick
  wallsKill: boolean;
  mult: number; // score multiplier
}

export const DIFF_ORDER: Difficulty[] = ["casual", "classic", "blazing"];

export const DIFFS: Record<Difficulty, DiffDef> = {
  casual: {
    id: "casual",
    label: "CASUAL",
    tag: "Wrap walls · mellow pace",
    baseInterval: 150,
    minInterval: 96,
    wallsKill: false,
    mult: 1,
  },
  classic: {
    id: "classic",
    label: "CLASSIC",
    tag: "Solid walls · honest pace",
    baseInterval: 112,
    minInterval: 70,
    wallsKill: true,
    mult: 2,
  },
  blazing: {
    id: "blazing",
    label: "BLAZING",
    tag: "Solid walls · venom speed",
    baseInterval: 80,
    minInterval: 56,
    wallsKill: true,
    mult: 3,
  },
};

export const DIRS: Record<Dir, Vec> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const OPPOSITE: Record<Dir, Dir> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

/* ---------- persistence ---------- */

const BEST_PREFIX = "serpentine.best.";
const MUTE_KEY = "serpentine.muted";

export function loadBests(): Bests {
  const out: Bests = { casual: 0, classic: 0, blazing: 0 };
  try {
    for (const d of DIFF_ORDER) {
      const v = parseInt(localStorage.getItem(BEST_PREFIX + d) ?? "0", 10);
      if (Number.isFinite(v) && v > 0) out[d] = v;
    }
  } catch {
    /* storage unavailable */
  }
  return out;
}

export function saveBest(d: Difficulty, value: number): void {
  try {
    localStorage.setItem(BEST_PREFIX + d, String(value));
  } catch {
    /* ignore */
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveMuted(m: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, m ? "1" : "0");
  } catch {
    /* ignore */
  }
}
