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
  const radius = 130;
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
              animation: `specialist-fade-in 400ms ease-out ${i * 120}ms forwards`,
              textAlign: "center",
            }}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 100 100"
              style={{
                display: "block",
                margin: "0 auto",
                animation: `specialist-pulse 1.4s ease-in-out ${i * 120 + 400}ms infinite`,
              }}
            >
              <circle cx="50" cy="50" r="42" fill="#ff5722" opacity="0.85" />
            </svg>
            <div
              style={{
                marginTop: 6,
                fontSize: 10,
                color: "rgba(255,255,255,0.45)",
                letterSpacing: "0.1em",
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
            filter: drop-shadow(0 0 6px #ff572266);
          }
          50% {
            filter: drop-shadow(0 0 14px #ff5722cc);
          }
        }
      `}</style>
    </div>
  );
}
