"use client";

const SPECIALISTS = [
  { label: "OPS", angle: -90 },
  { label: "FINANCE", angle: -18 },
  { label: "MARKETING", angle: 54 },
  { label: "CX", angle: 126 },
  { label: "TECH", angle: 198 },
];

export function SpecialistOrbs({ active }: { active: boolean }) {
  if (!active) return null;
  const radius = 150;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
      aria-hidden
    >
      {SPECIALISTS.map((s, i) => {
        const rad = (s.angle * Math.PI) / 180;
        const x = Math.cos(rad) * radius;
        const y = Math.sin(rad) * radius;
        return (
          <div
            key={s.label}
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
              opacity: 0,
              animation: `specialist-fade-in 600ms ease-out ${i * 180}ms forwards`,
              textAlign: "center",
            }}
          >
            <svg
              width="36"
              height="36"
              viewBox="0 0 100 100"
              style={{
                display: "block",
                margin: "0 auto",
                animation: `specialist-pulse 1.5s ease-in-out ${i * 180 + 600}ms infinite`,
              }}
            >
              <defs>
                <radialGradient id={`spec-grad-${s.label}`} cx="50%" cy="42%" r="60%">
                  <stop offset="0%" stopColor="#ff5722" stopOpacity="1" />
                  <stop offset="60%" stopColor="#ff5722" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#ff5722" stopOpacity="0.4" />
                </radialGradient>
              </defs>
              <circle
                cx="50"
                cy="50"
                r="42"
                fill={`url(#spec-grad-${s.label})`}
              />
            </svg>
            <div
              style={{
                marginTop: 8,
                fontSize: 10,
                color: "rgba(255,255,255,0.65)",
                letterSpacing: "0.18em",
                textShadow: "0 0 8px rgba(255,87,34,0.3)",
              }}
            >
              {s.label}
            </div>
          </div>
        );
      })}

      <style jsx>{`
        @keyframes specialist-fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes specialist-pulse {
          0%,
          100% {
            filter: drop-shadow(0 0 8px #ff572277);
            transform: scale(1);
          }
          50% {
            filter: drop-shadow(0 0 22px #ff5722dd);
            transform: scale(1.08);
          }
        }
      `}</style>
    </div>
  );
}
