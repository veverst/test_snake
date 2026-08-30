const FLIES = [
  { left: "8%", top: "22%", color: "#7ef0b2", dur: "9s", delay: "0s" },
  { left: "16%", top: "74%", color: "#ffc24b", dur: "12s", delay: "1.2s" },
  { left: "28%", top: "38%", color: "#7ef0b2", dur: "10s", delay: "2.4s" },
  { left: "64%", top: "18%", color: "#ff8a70", dur: "11s", delay: "0.8s" },
  { left: "78%", top: "56%", color: "#7ef0b2", dur: "13s", delay: "3s" },
  { left: "88%", top: "30%", color: "#ffc24b", dur: "9.5s", delay: "1.8s" },
  { left: "46%", top: "86%", color: "#7ef0b2", dur: "12.5s", delay: "0.4s" },
  { left: "58%", top: "64%", color: "#d8f66b", dur: "10.5s", delay: "2s" },
];

export default function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* base wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 0%, #0c231a 0%, #081712 45%, #060f0b 100%)",
        }}
      />
      {/* blueprint grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(126,240,178,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(126,240,178,0.05) 1px, transparent 1px)",
          backgroundSize: "42px 42px",
          maskImage: "radial-gradient(ellipse at 50% 38%, black 25%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 38%, black 25%, transparent 78%)",
        }}
      />
      {/* ambient glows */}
      <div
        className="ambient-pulse absolute -top-32 -left-32 h-[420px] w-[420px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(79,217,143,0.16) 0%, transparent 65%)" }}
      />
      <div
        className="ambient-pulse absolute -bottom-40 -right-28 h-[460px] w-[460px] rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(229,69,58,0.13) 0%, transparent 65%)",
          animationDelay: "3.2s",
        }}
      />
      {/* fireflies */}
      {FLIES.map((f, i) => (
        <span
          key={i}
          className="firefly"
          style={
            {
              left: f.left,
              top: f.top,
              background: f.color,
              boxShadow: `0 0 8px ${f.color}`,
              "--dur": f.dur,
              "--delay": f.delay,
            } as React.CSSProperties
          }
        />
      ))}
      {/* vignette */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 52%, rgba(3,8,6,0.6) 100%)" }}
      />
    </div>
  );
}
