"use client";

import { useEffect, useState } from "react";

export type OrbMood = "idle" | "listening" | "thinking" | "speaking";

interface OrchOrbProps {
  mood: OrbMood;
  size?: number;
}

export function OrchOrb({ mood, size = 96 }: OrchOrbProps) {
  const [blink, setBlink] = useState(false);

  // Idle and listening: gentle blink every 5-8s
  useEffect(() => {
    if (mood !== "idle" && mood !== "listening") return;
    let alive = true;
    const next = () => {
      const wait = 5000 + Math.random() * 3000;
      setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        setTimeout(() => {
          if (alive) setBlink(false);
        }, 130);
        next();
      }, wait);
    };
    next();
    return () => {
      alive = false;
    };
  }, [mood]);

  // Speaking: blink in rhythm with text rendering, faster cadence
  useEffect(() => {
    if (mood !== "speaking") return;
    let alive = true;
    const next = () => {
      const wait = 700 + Math.random() * 700;
      setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        setTimeout(() => {
          if (alive) setBlink(false);
        }, 110);
        next();
      }, wait);
    };
    next();
    return () => {
      alive = false;
    };
  }, [mood]);

  const pulseDuration =
    mood === "thinking"
      ? "1.1s"
      : mood === "speaking"
        ? "1.6s"
        : mood === "listening"
          ? "2.4s"
          : "3s";

  const eyeHeight = blink ? 1 : mood === "thinking" ? 5 : 7;
  const eyeWidth = mood === "listening" ? 10 : 8;
  const eyeY = 50;
  const leftEyeX = 38;
  const rightEyeX = 62;

  const fill = mood === "thinking" ? "#ff7a45" : "#ff5722";
  const showRipple = mood === "speaking";

  return (
    <div
      style={{
        width: size,
        height: size,
        position: "relative",
        display: "inline-block",
      }}
      aria-label={`Orch is ${mood}`}
    >
      {showRipple && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            border: `2px solid ${fill}`,
            opacity: 0.7,
            animation: "orch-ripple 1.4s ease-out infinite",
          }}
        />
      )}
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        style={{
          display: "block",
          animation: `orch-pulse ${pulseDuration} ease-in-out infinite`,
        }}
      >
        <defs>
          <radialGradient id={`orch-gradient-${mood}`} cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor={fill} stopOpacity="1" />
            <stop offset="60%" stopColor={fill} stopOpacity="0.85" />
            <stop offset="100%" stopColor={fill} stopOpacity="0.45" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill={`url(#orch-gradient-${mood})`} />
        <ellipse
          cx={leftEyeX}
          cy={eyeY}
          rx={eyeWidth / 2}
          ry={eyeHeight / 2}
          fill="#0a0a0a"
        />
        <ellipse
          cx={rightEyeX}
          cy={eyeY}
          rx={eyeWidth / 2}
          ry={eyeHeight / 2}
          fill="#0a0a0a"
        />
      </svg>

      <style jsx>{`
        @keyframes orch-pulse {
          0%, 100% {
            transform: scale(1);
            filter: drop-shadow(0 0 8px ${fill}55);
          }
          50% {
            transform: scale(1.04);
            filter: drop-shadow(0 0 22px ${fill}99);
          }
        }
        @keyframes orch-ripple {
          0% {
            transform: scale(1);
            opacity: 0.7;
          }
          100% {
            transform: scale(1.5);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
