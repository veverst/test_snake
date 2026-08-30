import { useRef } from "react";
import { useSnakeGame } from "./game/useSnakeGame";
import type { Dir } from "./game/core";
import Background from "./components/Background";
import Hud from "./components/Hud";
import DPad from "./components/DPad";
import SidePanel from "./components/SidePanel";
import Overlays from "./components/Overlays";

function Logo() {
  return (
    <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="37" height="37" stroke="rgba(126,240,178,0.35)" strokeWidth="2" />
      <path
        d="M10 29c0-8 20-5 20-14 0-5-6-7-9-4"
        stroke="#5bd97e"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="30" cy="8.5" r="4.5" fill="#d8f66b" />
      <circle cx="31.5" cy="7.5" r="1.2" fill="#07271a" />
      <rect x="8" y="28" width="5" height="5" rx="1" fill="#ff6b5e" />
    </svg>
  );
}

export default function App() {
  const { ui, canvasRef, wrapRef, actions } = useSnakeGame();
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    swipeRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipeRef.current;
    swipeRef.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (Math.max(adx, ady) < 24) return;
    const dir: Dir = adx > ady ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    actions.queueDir(dir);
  };

  const centerIcon: "play" | "pause" = ui.phase === "playing" ? "pause" : "play";
  const onCenter = () => {
    if (ui.phase === "menu" || ui.phase === "over") actions.startRun();
    else actions.pauseToggle();
  };

  return (
    <div className="scanlines relative min-h-screen overflow-x-hidden font-body text-fog-100">
      <Background />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-3 px-3 py-4 sm:gap-4 sm:px-6 sm:py-6">
        {/* marquee */}
        <header className="bevel flex items-center justify-between gap-3 border border-mint-300/15 bg-pit-900/80 px-3 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <h1 className="title-glow font-display text-[13px] leading-none text-mint-300 sm:text-lg">
                SERPENTINE
              </h1>
              <p className="mt-1.5 hidden font-body text-[10px] font-semibold tracking-[0.28em] text-fog-400 sm:block">
                ARCADE SNAKE PROTOCOL
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="blink font-display text-[9px] text-gold-400">FREE PLAY</div>
            <div className="mt-1.5 font-body text-[10px] font-semibold tracking-widest text-fog-400">
              CABINET <span className="text-mint-300">Nº 21</span>
            </div>
          </div>
        </header>

        {/* HUD */}
        <Hud
          ui={ui}
          onTogglePause={actions.pauseToggle}
          onRestart={actions.startRun}
          onToggleMute={actions.toggleMute}
        />

        {/* pit + side panel */}
        <div className="grid flex-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6">
          <div className="flex flex-col gap-4">
            <div
              ref={wrapRef}
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              className="bevel relative mx-auto aspect-square w-full max-w-[620px] cursor-crosshair touch-none select-none border border-mint-300/20 bg-pit-950 lg:mx-0 lg:max-w-none"
              style={{
                boxShadow:
                  "0 0 0 1px rgba(126,240,178,0.07), 0 0 70px rgba(79,217,143,0.13), 0 26px 60px rgba(0,0,0,0.55)",
              }}
            >
              <canvas ref={canvasRef} className="block h-full w-full" />
              <Overlays
                ui={ui}
                onStart={actions.startRun}
                onResume={actions.pauseToggle}
                onRestart={actions.startRun}
                onMenu={actions.toMenu}
                onDifficulty={actions.setDifficulty}
              />
            </div>

            <DPad onDir={actions.queueDir} onCenter={onCenter} centerIcon={centerIcon} />
          </div>

          <SidePanel ui={ui} onDifficulty={actions.setDifficulty} />
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-mint-300/10 pb-1 pt-3 font-body text-[10px] tracking-widest text-fog-400">
          <span>
            <span className="text-mint-300">R</span> RESTART · <span className="text-mint-300">M</span> SOUND ·{" "}
            <span className="text-mint-300">P</span> PAUSE
          </span>
          <span className="hidden sm:inline">
            SERPENTINE <span className="text-coral-400">v2.1</span> — INSERT NO COINS
          </span>
        </footer>
      </div>
    </div>
  );
}
