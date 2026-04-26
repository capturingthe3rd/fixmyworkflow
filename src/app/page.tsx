"use client";

import { useEffect, useState } from "react";
import { OrchChat } from "@/components/OrchChat";
import { OrchReport } from "@/components/OrchReport";
import type { Report } from "@/lib/types";

type Stage = "intro" | "chat" | "report";

export default function Home() {
  const [stage, setStage] = useState<Stage>("intro");
  const [report, setReport] = useState<Report | null>(null);

  function startChat() {
    setStage("chat");
  }

  function onReportReady(r: Report) {
    setReport(r);
    setStage("report");
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0a0a0a",
        color: "rgba(255,255,255,0.9)",
      }}
    >
      {stage === "intro" && <Intro onStart={startChat} />}
      {stage === "chat" && (
        <div style={{ paddingTop: 60 }}>
          <OrchChat onReportReady={onReportReady} />
        </div>
      )}
      {stage === "report" && report && <OrchReport report={report} />}
    </main>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  const [orbShown, setOrbShown] = useState(false);
  const [taglineShown, setTaglineShown] = useState(false);
  const [buttonShown, setButtonShown] = useState(false);
  const [eyesOpen, setEyesOpen] = useState(false);

  useEffect(() => {
    // Cold-open beat sequence:
    // 0:    fade in orb (closed eyes)
    // 0.6s: open eyes (blink in)
    // 1.4s: tagline fades in
    // 2.4s: button fades in
    const t1 = setTimeout(() => setOrbShown(true), 100);
    const t2 = setTimeout(() => setEyesOpen(true), 700);
    const t3 = setTimeout(() => setTaglineShown(true), 1500);
    const t4 = setTimeout(() => setButtonShown(true), 2500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, []);

  const eyeRy = eyesOpen ? 4 : 0.6;

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 20px",
        textAlign: "center",
      }}
    >
      <svg
        width="200"
        height="200"
        viewBox="0 0 100 100"
        style={{
          opacity: orbShown ? 1 : 0,
          transition: "opacity 1.2s ease-out",
          animation: orbShown ? "orch-pulse-intro 3.4s ease-in-out infinite" : "none",
        }}
      >
        <defs>
          <radialGradient id="intro-gradient" cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#ff5722" stopOpacity="1" />
            <stop offset="60%" stopColor="#ff5722" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#ff5722" stopOpacity="0.45" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill="url(#intro-gradient)" />
        <ellipse
          cx="38"
          cy="50"
          rx="4"
          ry={eyeRy}
          fill="#0a0a0a"
          style={{ transition: "ry 220ms ease" }}
        />
        <ellipse
          cx="62"
          cy="50"
          rx="4"
          ry={eyeRy}
          fill="#0a0a0a"
          style={{ transition: "ry 220ms ease" }}
        />
      </svg>

      <h1
        style={{
          marginTop: 56,
          fontSize: 26,
          fontWeight: 500,
          maxWidth: 560,
          lineHeight: 1.4,
          color: "rgba(255,255,255,0.95)",
          opacity: taglineShown ? 1 : 0,
          transform: taglineShown ? "translateY(0)" : "translateY(8px)",
          transition: "opacity 1s ease, transform 1s ease",
        }}
      >
        Don&apos;t know where to start with AI? Figure it out with Orch.
      </h1>

      <button
        onClick={onStart}
        style={{
          marginTop: 44,
          padding: "14px 28px",
          fontSize: 14,
          color: "#ff5722",
          border: "1px solid rgba(255, 87, 34, 0.4)",
          borderRadius: 999,
          cursor: "pointer",
          letterSpacing: "0.06em",
          opacity: buttonShown ? 1 : 0,
          transform: buttonShown ? "translateY(0)" : "translateY(8px)",
          transition: "opacity 1s ease, transform 1s ease, border-color 200ms ease, color 200ms ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = "#ff5722";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "rgba(255, 87, 34, 0.4)";
        }}
      >
        start the conversation →
      </button>

      <style jsx>{`
        @keyframes orch-pulse-intro {
          0%,
          100% {
            transform: scale(1);
            filter: drop-shadow(0 0 16px #ff572255);
          }
          50% {
            transform: scale(1.035);
            filter: drop-shadow(0 0 36px #ff5722bb);
          }
        }
      `}</style>
    </div>
  );
}
