import { useCallback, useEffect, useRef, useState } from "react";
import {
  COLS,
  ROWS,
  DIRS,
  DIFFS,
  OPPOSITE,
  GOLDEN_EVERY,
  GOLDEN_TTL,
  POINTS,
  GOLDEN_POINTS,
  loadBests,
  saveBest,
  loadMuted,
  saveMuted,
} from "./core";
import type { Bests, Dir, Difficulty, Phase, Vec } from "./core";
import { renderScene } from "./render";
import type { Floater, Particle, Scene } from "./render";
import { sfx } from "./audio";

export interface UiState {
  phase: Phase;
  score: number;
  length: number;
  foods: number;
  speedPct: number; // 0..1 how far the tick has accelerated
  difficulty: Difficulty;
  bests: Bests;
  newBest: boolean;
  win: boolean;
  muted: boolean;
}

const CORAL_BURST = ["#ff6b5e", "#ff8a70", "#ffc24b", "#e5453a"];
const GOLD_BURST = ["#ffd23f", "#ffc24b", "#fff3b0", "#f5a623"];
const DEATH_BURST = ["#7ef0b2", "#d8f66b", "#5bd97e", "#eaf7ee"];

function emptyCells(snake: Vec[], avoid: Vec[] = []): Vec[] {
  const taken = new Set<string>();
  for (const s of snake) taken.add(`${s.x},${s.y}`);
  for (const a of avoid) taken.add(`${a.x},${a.y}`);
  const out: Vec[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!taken.has(`${x},${y}`)) out.push({ x, y });
    }
  }
  return out;
}

function makeScene(diff: Difficulty): Scene {
  const def = DIFFS[diff];
  const cx = Math.floor(COLS / 2);
  const cy = Math.floor(ROWS / 2);
  const snake: Vec[] = [
    { x: cx + 1, y: cy },
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
  ];
  const sc: Scene = {
    diffId: diff,
    wallsKill: def.wallsKill,
    phase: "menu",
    win: false,
    dir: "right",
    snake,
    prevSnake: snake.map((s) => ({ ...s })),
    food: { x: cx + 6, y: cy },
    golden: null,
    score: 0,
    foods: 0,
    interval: def.baseInterval,
    baseInterval: def.baseInterval,
    minInterval: def.minInterval,
    pendingGrow: 0,
    particles: [],
    floaters: [],
    shake: 0,
    flash: 0,
    flashColor: "#ff5040",
    size: 0,
  };
  const cells = emptyCells(snake);
  if (cells.length) sc.food = cells[Math.floor(Math.random() * cells.length)];
  return sc;
}

function spawnBurst(sc: Scene, cellX: number, cellY: number, colors: string[], n = 12, power = 150): void {
  const c = sc.size / COLS || 20;
  const px = (cellX + 0.5) * c;
  const py = (cellY + 0.5) * c;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * power;
    const p: Particle = {
      x: px,
      y: py,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 30,
      g: 260,
      life: 1,
      maxMs: 420 + Math.random() * 380,
      size: c * (0.09 + Math.random() * 0.12),
      color: colors[Math.floor(Math.random() * colors.length)],
    };
    sc.particles.push(p);
  }
}

export function useSnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<Scene | null>(null);
  if (!sceneRef.current) sceneRef.current = makeScene("classic");
  const accRef = useRef(0);
  const queueRef = useRef<Dir[]>([]);
  const dprRef = useRef(1);
  const bestsRef = useRef<Bests>(loadBests());

  const [ui, setUi] = useState<UiState>(() => ({
    phase: "menu",
    score: 0,
    length: 3,
    foods: 0,
    speedPct: 0,
    difficulty: "classic",
    bests: bestsRef.current,
    newBest: false,
    win: false,
    muted: loadMuted(),
  }));

  const sync = useCallback((patch: Partial<UiState>) => {
    setUi((u) => ({ ...u, ...patch }));
  }, []);

  /* ---------- lifecycle helpers ---------- */

  const spawnFood = (sc: Scene): boolean => {
    const cells = emptyCells(sc.snake, sc.golden ? [sc.golden.pos] : []);
    if (cells.length === 0) return false;
    sc.food = cells[Math.floor(Math.random() * cells.length)];
    return true;
  };

  const spawnGolden = (sc: Scene): void => {
    const cells = emptyCells(sc.snake, [sc.food]);
    if (cells.length === 0) return;
    sc.golden = { pos: cells[Math.floor(Math.random() * cells.length)], ttl: GOLDEN_TTL };
  };

  const finish = useCallback(
    (sc: Scene, win: boolean) => {
      sc.phase = "over";
      sc.win = win;
      sc.shake = win ? 9 : 16;
      sc.flash = 1;
      sc.flashColor = win ? "#7ef0b2" : "#ff5040";
      spawnBurst(sc, sc.snake[0].x, sc.snake[0].y, win ? GOLD_BURST : DEATH_BURST, 22, 200);
      if (win) sfx.win();
      else sfx.die();
      let newBest = false;
      if (sc.score > bestsRef.current[sc.diffId]) {
        bestsRef.current = { ...bestsRef.current, [sc.diffId]: sc.score };
        saveBest(sc.diffId, sc.score);
        newBest = sc.score > 0;
      }
      sync({ phase: "over", win, newBest, bests: bestsRef.current, score: sc.score });
    },
    [sync]
  );

  const stepGame = useCallback(() => {
    const sc = sceneRef.current!;
    const def = DIFFS[sc.diffId];

    const q = queueRef.current;
    if (q.length > 0) {
      const d = q.shift()!;
      if (d !== sc.dir && d !== OPPOSITE[sc.dir]) sc.dir = d;
    }

    const dv = DIRS[sc.dir];
    const head = sc.snake[0];
    let nx = head.x + dv.x;
    let ny = head.y + dv.y;

    if (def.wallsKill) {
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
        finish(sc, false);
        return;
      }
    } else {
      nx = (nx + COLS) % COLS;
      ny = (ny + ROWS) % ROWS;
    }

    const eatsFood = nx === sc.food.x && ny === sc.food.y;
    const eatsGold = sc.golden !== null && nx === sc.golden.pos.x && ny === sc.golden.pos.y;
    const growBy = (eatsFood ? 1 : 0) + (eatsGold ? 2 : 0);

    const body = growBy > 0 ? sc.snake : sc.snake.slice(0, -1);
    if (body.some((s) => s.x === nx && s.y === ny)) {
      finish(sc, false);
      return;
    }

    sc.prevSnake = sc.snake.map((s) => ({ ...s }));
    sc.snake.unshift({ x: nx, y: ny });

    let skipPop = growBy > 0;
    if (growBy > 0) sc.pendingGrow += growBy - 1;
    if (!skipPop && sc.pendingGrow > 0) {
      sc.pendingGrow -= 1;
      skipPop = true;
    }
    if (!skipPop) sc.snake.pop();

    if (eatsFood) {
      sc.foods += 1;
      const gained = POINTS * def.mult;
      sc.score += gained;
      sc.interval = Math.max(def.minInterval, def.baseInterval - sc.foods * 2);
      spawnBurst(sc, nx, ny, CORAL_BURST);
      sc.floaters.push({ x: nx, y: ny, text: `+${gained}`, life: 1, color: "#ff8a70" });
      sfx.eat();
      if (!spawnFood(sc)) {
        finish(sc, true); // entire grid is snake — perfect clear
        return;
      }
      if (sc.foods % GOLDEN_EVERY === 0) spawnGolden(sc);
    }

    if (eatsGold && sc.golden) {
      const gained = GOLDEN_POINTS * def.mult;
      sc.score += gained;
      spawnBurst(sc, nx, ny, GOLD_BURST, 18, 190);
      sc.floaters.push({ x: nx, y: ny, text: `+${gained}`, life: 1, color: "#ffd23f" });
      sc.golden = null;
      sfx.golden();
    }

    if (sc.golden) {
      sc.golden.ttl -= 1;
      if (sc.golden.ttl <= 0) {
        spawnBurst(sc, sc.golden.pos.x, sc.golden.pos.y, ["#8fb8a4", "#5b7d6c"], 6, 60);
        sc.golden = null;
      }
    }

    sync({
      score: sc.score,
      length: sc.snake.length,
      foods: sc.foods,
      speedPct:
        def.baseInterval === def.minInterval
          ? 0
          : (def.baseInterval - sc.interval) / (def.baseInterval - def.minInterval),
    });
  }, [finish, sync]);

  /* ---------- public actions ---------- */

  const startRun = useCallback(() => {
    const diff = sceneRef.current!.diffId;
    const size = sceneRef.current!.size;
    const sc = makeScene(diff);
    sc.size = size;
    sc.phase = "playing";
    sceneRef.current = sc;
    accRef.current = 0;
    queueRef.current = [];
    sfx.ensure();
    sfx.start();
    sync({
      phase: "playing",
      score: 0,
      length: 3,
      foods: 0,
      speedPct: 0,
      newBest: false,
      win: false,
    });
  }, [sync]);

  const pauseToggle = useCallback(() => {
    const sc = sceneRef.current!;
    if (sc.phase === "playing") {
      sc.phase = "paused";
      sfx.ui();
      sync({ phase: "paused" });
    } else if (sc.phase === "paused") {
      sc.phase = "playing";
      sfx.ui();
      sync({ phase: "playing" });
    }
  }, [sync]);

  const setDifficulty = useCallback(
    (d: Difficulty) => {
      const cur = sceneRef.current!;
      const size = cur.size;
      const wasMenu = cur.phase === "menu";
      const sc = makeScene(d);
      sc.size = size;
      sceneRef.current = sc;
      accRef.current = 0;
      queueRef.current = [];
      sfx.ensure();
      sfx.ui();
      if (wasMenu) {
        sync({ difficulty: d });
      } else {
        sc.phase = "playing";
        sfx.start();
        sync({
          difficulty: d,
          phase: "playing",
          score: 0,
          length: 3,
          foods: 0,
          speedPct: 0,
          newBest: false,
          win: false,
        });
      }
    },
    [sync]
  );

  const toMenu = useCallback(() => {
    const diff = sceneRef.current!.diffId;
    const size = sceneRef.current!.size;
    const sc = makeScene(diff);
    sc.size = size;
    sceneRef.current = sc;
    queueRef.current = [];
    sfx.ui();
    sync({ phase: "menu", score: 0, length: 3, foods: 0, speedPct: 0, newBest: false, win: false });
  }, [sync]);

  const queueDir = useCallback(
    (d: Dir) => {
      let sc = sceneRef.current!;
      if (sc.phase === "menu") {
        startRun();
        sc = sceneRef.current!;
      }
      if (sc.phase !== "playing") return;
      const last = queueRef.current.length > 0 ? queueRef.current[queueRef.current.length - 1] : sc.dir;
      if (d === last || d === OPPOSITE[last]) return;
      if (queueRef.current.length < 3) {
        queueRef.current.push(d);
        sfx.turn();
      }
    },
    [startRun]
  );

  const toggleMute = useCallback(() => {
    setUi((u) => {
      const m = !u.muted;
      sfx.muted = m;
      saveMuted(m);
      if (!m) {
        sfx.ensure();
        sfx.ui();
      }
      return { ...u, muted: m };
    });
  }, []);

  /* ---------- main loop + resize ---------- */

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    sfx.muted = loadMuted();

    const ro = new ResizeObserver(() => {
      const w = wrap.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      dprRef.current = dpr;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(w * dpr));
      sceneRef.current!.size = w;
    });
    ro.observe(wrap);

    let raf = 0;
    let last = performance.now();
    let interp = 1;

    const frame = (t: number) => {
      const sc = sceneRef.current!;
      const dt = Math.min(100, Math.max(0, t - last));
      last = t;

      if (sc.phase === "playing") {
        accRef.current += dt;
        let guard = 0;
        while (accRef.current >= sc.interval && guard++ < 5) {
          accRef.current -= sc.interval;
          stepGame();
          if (sceneRef.current!.phase !== "playing") {
            accRef.current = 0;
            break;
          }
        }
        interp = Math.min(1, accRef.current / sc.interval);
      } else {
        interp = 1;
      }

      /* fx decay + particle integration */
      sc.shake *= Math.pow(0.9, dt / 16.7);
      if (sc.shake < 0.3) sc.shake = 0;
      sc.flash = Math.max(0, sc.flash - dt / 420);
      if (sc.particles.length > 0) {
        const keep: Particle[] = [];
        for (const p of sc.particles) {
          p.life -= dt / p.maxMs;
          if (p.life <= 0) continue;
          p.vy += (p.g * dt) / 1000;
          p.x += (p.vx * dt) / 1000;
          p.y += (p.vy * dt) / 1000;
          keep.push(p);
        }
        sc.particles = keep;
      }
      if (sc.floaters.length > 0) {
        const keepF: Floater[] = [];
        for (const f of sc.floaters) {
          f.life -= dt / 950;
          if (f.life > 0) keepF.push(f);
        }
        sc.floaters = keepF;
      }

      renderScene(ctx, sc, t / 1000, interp, dprRef.current);
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [stepGame]);

  /* ---------- keyboard + visibility ---------- */

  useEffect(() => {
    const dirMap: Record<string, Dir> = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      w: "up",
      s: "down",
      a: "left",
      d: "right",
      W: "up",
      S: "down",
      A: "left",
      D: "right",
    };

    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      const sc = sceneRef.current!;
      if (dirMap[k]) {
        e.preventDefault();
        queueDir(dirMap[k]);
        return;
      }
      if (k === " ") {
        e.preventDefault();
        if (sc.phase === "menu" || sc.phase === "over") startRun();
        else pauseToggle();
        return;
      }
      if (k === "Enter") {
        if (sc.phase === "menu" || sc.phase === "over") {
          e.preventDefault();
          startRun();
        }
        return;
      }
      if (k === "p" || k === "P" || k === "Escape") {
        if (sc.phase === "playing" || sc.phase === "paused") pauseToggle();
        return;
      }
      if (k === "r" || k === "R") {
        if (sc.phase !== "menu") startRun();
        return;
      }
      if (k === "m" || k === "M") {
        toggleMute();
      }
    };

    const onVis = () => {
      const sc = sceneRef.current!;
      if (document.hidden && sc.phase === "playing") {
        sc.phase = "paused";
        sync({ phase: "paused" });
      }
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [queueDir, startRun, pauseToggle, toggleMute, sync]);

  return {
    ui,
    canvasRef,
    wrapRef,
    actions: { startRun, pauseToggle, setDifficulty, toMenu, queueDir, toggleMute },
  };
}
