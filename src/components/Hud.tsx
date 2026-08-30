import type { UiState } from "../game/useSnakeGame";

interface Props {
  ui: UiState;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
}

function PauseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="4" width="4.5" height="16" />
      <rect x="13.5" y="4" width="4.5" height="16" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4l13 8-13 8z" />
    </svg>
  );
}

function RestartIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3.2-6.9" />
      <path d="M3 4v5h5" />
    </svg>
  );
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none" />
      {muted ? (
        <>
          <path d="M16 9.5l5 5" />
          <path d="M21 9.5l-5 5" />
        </>
      ) : (
        <>
          <path d="M15.5 9.2a4.2 4.2 0 0 1 0 5.6" />
          <path d="M18.5 6.8a8 8 0 0 1 0 10.4" />
        </>
      )}
    </svg>
  );
}

function Stat({
  label,
  suffix,
  value,
  tone,
  popKey,
}: {
  label: string;
  suffix?: string;
  value: string;
  tone: string;
  popKey?: string | number;
}) {
  return (
    <div className="bevel-sm min-w-[104px] flex-1 border border-mint-300/15 bg-pit-900/85 px-3 py-2">
      <div className="font-display text-[8px] tracking-wide text-fog-400">
        {label}
        {suffix ? <span className="hidden sm:inline"> · {suffix}</span> : null}
      </div>
      <div key={popKey} className={`score-pop mt-1 font-display text-sm sm:text-lg ${tone}`}>
        {value}
      </div>
    </div>
  );
}

export default function Hud({ ui, onTogglePause, onRestart, onToggleMute }: Props) {
  const bars = 1 + Math.round(ui.speedPct * 5);
  const paused = ui.phase === "paused";
  const inRun = ui.phase === "playing" || ui.phase === "paused";

  return (
    <div className="flex flex-wrap items-stretch gap-2">
      <Stat label="SCORE" value={String(ui.score).padStart(5, "0")} tone="text-gold-400" popKey={ui.score} />
      <Stat label="BEST" suffix={ui.difficulty.toUpperCase()} value={String(ui.bests[ui.difficulty]).padStart(5, "0")} tone="text-mint-300" />
      <Stat label="LENGTH" value={String(ui.length)} tone="text-coral-400" />

      <div className="bevel-sm hidden min-w-[104px] flex-1 border border-mint-300/15 bg-pit-900/85 px-3 py-2 sm:block">
        <div className="font-display text-[8px] tracking-wide text-fog-400">VELOCITY</div>
        <div className="mt-2.5 flex items-end gap-1">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className={`w-2.5 transition-colors duration-200 ${
                i < bars ? (i >= 4 ? "bg-coral-400" : "bg-gold-400") : "bg-pit-700"
              }`}
              style={{ height: 6 + i * 2.5 }}
            />
          ))}
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onTogglePause}
          disabled={!inRun}
          className="btn-arcade btn-ghost bevel-sm disabled:cursor-not-allowed disabled:opacity-40"
          aria-label={paused ? "Resume" : "Pause"}
        >
          {paused ? <PlayIcon /> : <PauseIcon />}
          <span className="hidden sm:inline">{paused ? "RESUME" : "PAUSE"}</span>
        </button>
        <button
          type="button"
          onClick={onRestart}
          disabled={ui.phase === "menu"}
          className="btn-arcade btn-ghost bevel-sm disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Restart"
        >
          <RestartIcon />
          <span className="hidden sm:inline">RESTART</span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className={`btn-arcade bevel-sm ${ui.muted ? "btn-ghost" : "btn-mint"}`}
          aria-label={ui.muted ? "Unmute" : "Mute"}
        >
          <SoundIcon muted={ui.muted} />
        </button>
      </div>
    </div>
  );
}
