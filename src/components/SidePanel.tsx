import { DIFF_ORDER, DIFFS } from "../game/core";
import type { Difficulty } from "../game/core";
import type { UiState } from "../game/useSnakeGame";

interface Props {
  ui: UiState;
  onDifficulty: (d: Difficulty) => void;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display text-[9px] tracking-wide text-mint-300/80">
      <span className="text-coral-400">//</span> {children}
    </h2>
  );
}

export default function SidePanel({ ui, onDifficulty }: Props) {
  return (
    <aside className="flex flex-col gap-4">
      <section className="bevel border border-mint-300/15 bg-pit-900/80 p-4">
        <SectionTitle>SELECT MODE</SectionTitle>
        <div className="mt-3 flex flex-col gap-2">
          {DIFF_ORDER.map((d) => {
            const def = DIFFS[d];
            const active = ui.difficulty === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onDifficulty(d)}
                className={`bevel-sm group flex w-full items-center justify-between gap-2 border px-3 py-2.5 text-left transition-all duration-150 ${
                  active
                    ? "border-gold-400/70 bg-pit-700/90"
                    : "border-mint-300/15 bg-pit-800/70 hover:translate-x-0.5 hover:border-mint-300/45"
                }`}
                aria-pressed={active}
              >
                <span>
                  <span className={`font-display text-[9px] ${active ? "text-gold-400" : "text-mint-200"}`}>
                    {def.label}
                  </span>
                  <span className="mt-1 block font-body text-[11px] leading-tight text-fog-400">
                    {def.tag} · ×{def.mult} pts
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-body text-[9px] font-bold tracking-widest text-fog-400">BEST</span>
                  <span className={`font-display text-[10px] ${active ? "text-gold-400" : "text-mint-300"}`}>
                    {ui.bests[d]}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 font-body text-[11px] leading-snug text-fog-400">
          Switching mode mid-run restarts the pit instantly.
        </p>
      </section>

      <section className="bevel border border-mint-300/15 bg-pit-900/80 p-4">
        <SectionTitle>CONTROLS</SectionTitle>
        <ul className="mt-3 hidden flex-col gap-2.5 md:flex">
          <li className="flex items-center justify-between gap-3">
            <span className="flex gap-1">
              <span className="keycap">↑</span>
              <span className="keycap">↓</span>
              <span className="keycap">←</span>
              <span className="keycap">→</span>
              <span className="font-body text-[10px] text-fog-400">/ WASD</span>
            </span>
            <span className="font-body text-xs text-fog-300">Steer</span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="flex gap-1">
              <span className="keycap">SPACE</span>
              <span className="keycap">P</span>
            </span>
            <span className="font-body text-xs text-fog-300">Pause / resume</span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="flex gap-1">
              <span className="keycap">R</span>
              <span className="keycap">ENTER</span>
            </span>
            <span className="font-body text-xs text-fog-300">Restart / start</span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="keycap">M</span>
            <span className="font-body text-xs text-fog-300">Sound on / off</span>
          </li>
        </ul>
        <ul className="mt-3 flex flex-col gap-2.5 md:hidden">
          <li className="flex items-center justify-between gap-3">
            <span className="font-body text-xs text-fog-300">Swipe on the board</span>
            <span className="font-display text-[8px] text-mint-300">STEER</span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="font-body text-xs text-fog-300">On-screen D-pad</span>
            <span className="font-display text-[8px] text-mint-300">STEER</span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <span className="font-body text-xs text-fog-300">Center pad button</span>
            <span className="font-display text-[8px] text-mint-300">PAUSE</span>
          </li>
        </ul>
      </section>

      <section className="bevel border border-mint-300/15 bg-pit-900/80 p-4">
        <SectionTitle>FIELD INTEL</SectionTitle>
        <ul className="mt-3 flex flex-col gap-2.5 font-body text-[11px] leading-snug text-fog-300">
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-block h-3 w-3 shrink-0 rounded-full bg-coral-400 shadow-[0_0_8px_rgba(255,107,94,0.8)]" />
            Orb = +10 × mode. Every orb nudges your velocity up.
          </li>
          <li className="flex items-start gap-2.5">
            <span
              className="mt-0.5 inline-block h-3 w-3 shrink-0 rotate-45 bg-gold-400 shadow-[0_0_8px_rgba(255,194,75,0.8)]"
            />
            Every 5th orb summons a gold shard: +50 × mode, but it fades fast.
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-block h-3 w-3 shrink-0 rounded-full bg-lime-300 shadow-[0_0_8px_rgba(216,246,107,0.7)]" />
            CASUAL wraps through walls. CLASSIC &amp; BLAZING walls bite back — so does your tail.
          </li>
        </ul>
      </section>
    </aside>
  );
}
