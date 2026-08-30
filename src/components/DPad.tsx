import type { Dir } from "../game/core";

interface Props {
  onDir: (d: Dir) => void;
  onCenter: () => void;
  centerIcon: "play" | "pause";
}

function Chevron({ rotate }: { rotate: number }) {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: `rotate(${rotate}deg)` }}
      aria-hidden="true"
    >
      <path d="M5 15l7-7 7 7" />
    </svg>
  );
}

function CenterGlyph({ icon }: { icon: "play" | "pause" }) {
  if (icon === "play") {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M7 4l13 8-13 8z" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="4" width="4.5" height="16" />
      <rect x="13.5" y="4" width="4.5" height="16" />
    </svg>
  );
}

function PadBtn({
  label,
  onPress,
  className = "",
  children,
}: {
  label: string;
  onPress: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`bevel-sm flex aspect-square touch-none select-none items-center justify-center border border-mint-300/25 bg-pit-800/90 text-mint-300 transition-[transform,background] duration-75 active:translate-y-[2px] active:border-mint-300/60 active:bg-pit-700 ${className}`}
      onPointerDown={(e) => {
        e.preventDefault();
        onPress();
      }}
    >
      {children}
    </button>
  );
}

export default function DPad({ onDir, onCenter, centerIcon }: Props) {
  return (
    <div className="mx-auto grid w-52 grid-cols-3 gap-2 md:hidden" role="group" aria-label="Touch controls">
      <span aria-hidden="true" />
      <PadBtn label="Steer up" onPress={() => onDir("up")}>
        <Chevron rotate={0} />
      </PadBtn>
      <span aria-hidden="true" />
      <PadBtn label="Steer left" onPress={() => onDir("left")}>
        <Chevron rotate={-90} />
      </PadBtn>
      <PadBtn
        label={centerIcon === "play" ? "Start or resume" : "Pause"}
        onPress={onCenter}
        className="border-gold-400/50 bg-pit-700/90 text-gold-400 active:bg-pit-800"
      >
        <CenterGlyph icon={centerIcon} />
      </PadBtn>
      <PadBtn label="Steer right" onPress={() => onDir("right")}>
        <Chevron rotate={90} />
      </PadBtn>
      <span aria-hidden="true" />
      <PadBtn label="Steer down" onPress={() => onDir("down")}>
        <Chevron rotate={180} />
      </PadBtn>
      <span aria-hidden="true" />
    </div>
  );
}
