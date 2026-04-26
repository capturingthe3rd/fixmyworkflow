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
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShown(true), 600);
    return () => clearTimeout(t);
  }, []);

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
        width="120"
        height="120"
        viewBox="0 0 100 100"
        style={{
          animation: "orch-pulse-intro 3s ease-in-out infinite",
        }}
      >
        <defs>
          <radialGradient id="intro-gradient" cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#ff5722" stopOpacity="1" />
            <stop offset="60%" stopColor="#ff5722" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ff5722" stopOpacity="0.45" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill="url(#intro-gradient)" />
        <ellipse cx="38" cy="50" rx="4" ry="3.5" fill="#0a0a0a" />
        <ellipse cx="62" cy="50" rx="4" ry="3.5" fill="#0a0a0a" />
      </svg>

      <h1
        style={{
          marginTop: 36,
          fontSize: 22,
          fontWeight: 500,
          maxWidth: 520,
          lineHeight: 1.45,
          color: "rgba(255,255,255,0.95)",
          opacity: shown ? 1 : 0,
          transition: "opacity 800ms ease",
        }}
      >
        Don&apos;t know where to start with AI? Figure it out with Orch.
      </h1>

      <button
        onClick={onStart}
        style={{
          marginTop: 40,
          padding: "12px 24px",
          color: "#ff5722",
          border: "1px solid rgba(255, 87, 34, 0.4)",
          borderRadius: 999,
          cursor: "pointer",
          letterSpacing: "0.05em",
          opacity: shown ? 1 : 0,
          transition: "opacity 800ms ease 400ms",
        }}
      >
        start the conversation →
      </button>

      <style jsx>{`
        @keyframes orch-pulse-intro {
          0%,
          100% {
            transform: scale(1);
            filter: drop-shadow(0 0 12px #ff572255);
          }
          50% {
            transform: scale(1.04);
            filter: drop-shadow(0 0 28px #ff5722aa);
          }
        }
      `}</style>
    </div>
  );
}
