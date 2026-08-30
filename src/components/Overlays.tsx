import { DIFF_ORDER, DIFFS } from "../game/core";
import type { Difficulty } from "../game/core";
import type { UiState } from "../game/useSnakeGame";

interface Props {
  ui: UiState;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onDifficulty: (d: Difficulty) => void;
}

function SnakeMark() {
  return (
    <svg width="52" height="30" viewBox="0 0 52 30" fill="none" aria-hidden="true" className="mx-auto">
      <path
        d="M6 23c0-7 16-5 16-12S10 4 8 9m36 14c0-7-14-5-14-12 0-4 4-6 7-6"
        stroke="#5bd97e"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="45" cy="7" r="5.5" fill="#d8f66b" />
      <circle cx="46.5" cy="6" r="1.4" fill="#07271a" />
      <path d="M50 7l3-1.5M50 7l3 1.5" stroke="#ff5c4d" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function PlayGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4l13 8-13 8z" />
    </svg>
  );
}

export default function Overlays({ ui, onStart, onResume, onRestart, onMenu, onDifficulty }: Props) {
  const active = ui.phase !== "playing";

  return (
    <div
      className={`absolute inset-0 z-20 flex items-center justify-center p-3 transition-all duration-200 sm:p-5 ${
        active ? "pointer-events-auto bg-[rgba(4,13,9,0.74)] backdrop-blur-[3px]" : "pointer-events-none opacity-0"
      }`}
    >
      {ui.phase === "menu" && (
        <div className="rise-in bevel w-full max-w-[350px] border border-mint-300/25 bg-pit-900/95 px-5 py-6 text-center shadow-[0_0_60px_rgba(0,0,0,0.55)]">
          <SnakeMark />
          <h1 className="title-glow mt-2 font-display text-base text-mint-300 sm:text-lg">SERPENTINE</h1>
          <p className="mt-2 font-body text-xs text-fog-400">Eat. Grow. Don&apos;t bite yourself.</p>

          <div className="mt-4 grid grid-cols-3 gap-1.5">
            {DIFF_ORDER.map((d) => {
              const selected = ui.difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onDifficulty(d)}
                  aria-pressed={selected}
                  className={`bevel-sm border px-1 py-2 transition-colors duration-150 ${
                    selected
                      ? "border-gold-400/80 bg-pit-700 text-gold-400"
                      : "border-mint-300/20 bg-pit-800/80 text-fog-300 hover:border-mint-300/50"
                  }`}
                >
                  <span className="block font-display text-[8px]">{DIFFS[d].label}</span>
                  <span className={`mt-1 block font-body text-[10px] font-bold ${selected ? "text-gold-400" : "text-fog-400"}`}>
                    ★ {ui.bests[d]}
                  </span>
                </button>
              );
            })}
          </div>

          <button type="button" onClick={onStart} className="btn-arcade btn-amber bevel-sm mt-4 w-full">
            <PlayGlyph />
            START GAME
          </button>
          <div className="blink mt-3 font-display text-[8px] text-mint-300/90">PRESS ENTER</div>
          <div className="mt-3 flex items-center justify-center gap-1.5">
            <span className="keycap">↑↓←→</span>
            <span className="keycap">WASD</span>
            <span className="font-body text-[10px] text-fog-400">or swipe</span>
          </div>
        </div>
      )}

      {ui.phase === "paused" && (
        <div className="rise-in bevel w-full max-w-[320px] border border-mint-300/25 bg-pit-900/95 px-5 py-6 text-center shadow-[0_0_60px_rgba(0,0,0,0.55)]">
          <h2 className="title-glow font-display text-sm text-mint-300">PAUSED</h2>
          <p className="mt-2 font-body text-xs text-fog-400">The serpent waits in the dark…</p>
          <button type="button" onClick={onResume} className="btn-arcade btn-mint bevel-sm mt-4 w-full">
            <PlayGlyph />
            RESUME
          </button>
          <button type="button" onClick={onRestart} className="btn-arcade btn-ghost bevel-sm mt-2 w-full">
            RESTART RUN
          </button>
          <div className="mt-3 flex items-center justify-center gap-1.5">
            <span className="keycap">SPACE</span>
            <span className="font-body text-[10px] text-fog-400">resume</span>
            <span className="keycap">R</span>
            <span className="font-body text-[10px] text-fog-400">restart</span>
          </div>
        </div>
      )}

      {ui.phase === "over" && (
        <div className="rise-in bevel w-full max-w-[340px] border border-mint-300/25 bg-pit-900/95 px-5 py-6 text-center shadow-[0_0_60px_rgba(0,0,0,0.55)]">
          <h2
            className={`font-display text-sm sm:text-base ${
              ui.win ? "title-glow text-mint-300" : "text-coral-400"
            }`}
            style={ui.win ? undefined : { textShadow: "3px 3px 0 rgba(6,15,11,0.9), 0 0 24px rgba(255,107,94,0.45)" }}
          >
            {ui.win ? "GRID CLEARED" : "GAME OVER"}
          </h2>
          <p className="mt-2 font-body text-xs text-fog-400">
            {ui.win ? "A perfect run. The pit bows to you." : "The serpent has tasted its own tail."}
          </p>

          <div className="bevel-sm mt-4 border border-mint-300/15 bg-pit-800/80 px-4 py-3">
            <div className="font-display text-[8px] text-fog-400">FINAL SCORE</div>
            <div className="score-pop mt-1 font-display text-2xl text-gold-400">{ui.score}</div>
            <div className="mt-1.5 font-body text-[11px] text-fog-400">
              BEST <span className="font-bold text-mint-300">{ui.bests[ui.difficulty]}</span> · LENGTH{" "}
              <span className="font-bold text-coral-300">{ui.length}</span> · ORBS{" "}
              <span className="font-bold text-coral-300">{ui.foods}</span>
            </div>
            {ui.newBest && (
              <div className="blink mx-auto mt-2 inline-block border border-gold-400 bg-gold-400/15 px-2 py-1 font-display text-[8px] text-gold-400">
                ★ NEW RECORD ★
              </div>
            )}
          </div>

          <button type="button" onClick={onRestart} className="btn-arcade btn-amber bevel-sm mt-4 w-full">
            <PlayGlyph />
            PLAY AGAIN
          </button>
          <button type="button" onClick={onMenu} className="btn-arcade btn-ghost bevel-sm mt-2 w-full">
            BACK TO MENU
          </button>
          <div className="blink mt-3 font-display text-[8px] text-mint-300/90">PRESS ENTER</div>
        </div>
      )}
    </div>
  );
}
