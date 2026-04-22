"use client";

/**
 * Orch character — a glowing orange orb with eyes. Day-1 placeholder.
 * Ported from hackathon/fixmyworkflow-orch-v3-subway.jsx, simplified.
 *
 * Moods: idle | listening | thinking | speaking
 * - idle:      soft breath, half-open eyes
 * - listening: eyes wide open, subtle glow pulse
 * - thinking:  eyes squint, no speech indicator
 * - speaking:  speech line pulses below the eyes
 *
 * Day 3 task: replace with a proper 2D illustrated character per brief.
 */
import type { CSSProperties } from "react";

export type OrchMood = "idle" | "listening" | "thinking" | "speaking";

export function OrchCharacter({ mood = "idle", accent = "#ff5722" }: { mood?: OrchMood; accent?: string }) {
  const eyeHeight = mood === "thinking" ? 3 : mood === "idle" ? 6 : 10;

  const coreGlow: CSSProperties = {
    width: "88px",
    height: "88px",
    borderRadius: "50%",
    background: `radial-gradient(circle at 35% 35%, ${accent} 0%, ${accent}cc 45%, ${accent}55 80%, transparent 100%)`,
    boxShadow: `0 0 40px ${accent}88, 0 0 80px ${accent}44`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    position: "relative",
    animation: mood === "idle" ? "fmw-pulse 2.4s ease-in-out infinite" : undefined,
    transition: "all 0.4s ease",
  };

  const eyeStyle: CSSProperties = {
    width: "10px",
    height: `${eyeHeight}px`,
    background: "white",
    borderRadius: "100px",
    transition: "height 0.3s ease",
  };

  return (
    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: "14px" }}>
      <div style={coreGlow}>
        <div style={eyeStyle} />
        <div style={eyeStyle} />
        {mood === "speaking" && (
          <div
            style={{
              position: "absolute",
              bottom: "22px",
              width: "20px",
              height: "5px",
              background: "rgba(255,255,255,0.85)",
              borderRadius: "100px",
              animation: "fmw-pulse 0.45s ease-in-out infinite",
            }}
          />
        )}
      </div>
      <div
        style={{
          padding: "3px 12px",
          border: `1px solid ${accent}80`,
          borderRadius: "2px",
          fontSize: "9px",
          letterSpacing: "0.3em",
          textTransform: "uppercase",
          color: accent,
        }}
      >
        ORCH
      </div>
    </div>
  );
}
