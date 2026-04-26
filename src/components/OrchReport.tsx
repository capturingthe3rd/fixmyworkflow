"use client";

import { useState } from "react";
import type { Move, Report } from "@/lib/types";

const CATEGORY_LABELS: Record<string, string> = {
  OPS: "ops",
  FINANCE: "finance",
  MARKETING: "marketing",
  CX: "cx",
  TECH: "tech",
};

function MoveCard({ move, index }: { move: Move; index: number }) {
  return (
    <div
      style={{
        padding: "28px 0",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div style={{ display: "flex", gap: 14, alignItems: "baseline" }}>
        <span style={{ color: "rgba(255,255,255,0.25)", fontSize: 13 }}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <span
          style={{
            color: "#ff5722",
            fontSize: 11,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
          }}
        >
          {CATEGORY_LABELS[move.category] || move.category}
        </span>
      </div>
      <h3
        style={{
          margin: "10px 0 8px 0",
          fontSize: 18,
          fontWeight: 500,
          color: "rgba(255,255,255,0.95)",
        }}
      >
        {move.title}
      </h3>
      <p
        style={{
          margin: "0 0 14px 0",
          color: "rgba(255,255,255,0.65)",
        }}
      >
        {move.detail}
      </p>
      <div
        style={{
          display: "flex",
          gap: 18,
          fontSize: 13,
          color: "rgba(255,255,255,0.45)",
          flexWrap: "wrap",
        }}
      >
        <span>cost · {move.costEstimate}</span>
        <span>
          tool ·{" "}
          <span style={{ color: "rgba(255,255,255,0.85)" }}>
            {move.tool.name}
          </span>
        </span>
      </div>
      <p
        style={{
          margin: "8px 0 0 0",
          fontSize: 13,
          color: "rgba(255,255,255,0.45)",
        }}
      >
        why · {move.tool.why}
      </p>
    </div>
  );
}

export function OrchReport({ report }: { report: Report }) {
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);

  function saveReport() {
    if (!email) return;
    try {
      localStorage.setItem(
        "orch-report-" + Date.now(),
        JSON.stringify({
          email,
          report,
          savedAt: new Date().toISOString(),
        }),
      );
    } catch {
      // ignore
    }
    setSaved(true);
  }

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 640,
        margin: "0 auto",
        padding: "60px 20px",
      }}
    >
      <div style={{ marginBottom: 28 }}>
        <div
          style={{
            color: "rgba(255,255,255,0.35)",
            fontSize: 12,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            marginBottom: 6,
          }}
        >
          your plan
        </div>
        <h1
          style={{
            margin: 0,
            fontSize: 24,
            fontWeight: 500,
            color: "rgba(255,255,255,0.95)",
          }}
        >
          {report.moves.length} moves to start with.
        </h1>
        <p
          style={{
            margin: "10px 0 0 0",
            color: "rgba(255,255,255,0.45)",
          }}
        >
          Ranked by impact for your business. Pick one. Start there.
        </p>
      </div>

      {report.moves.map((m, i) => (
        <MoveCard key={i} move={m} index={i} />
      ))}

      <div
        style={{
          marginTop: 36,
          paddingTop: 24,
          borderTop: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div
          style={{
            color: "rgba(255,255,255,0.35)",
            fontSize: 12,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            marginBottom: 10,
          }}
        >
          save your plan
        </div>
        {!saved ? (
          <div
            style={{
              display: "flex",
              gap: 12,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              style={{
                flex: 1,
                minWidth: 200,
                padding: "10px 0",
                borderBottom: "1px solid rgba(255,255,255,0.18)",
                color: "rgba(255,255,255,0.9)",
              }}
            />
            <button
              onClick={saveReport}
              style={{
                padding: "10px 16px",
                color: "#ff5722",
                cursor: "pointer",
              }}
            >
              save →
            </button>
          </div>
        ) : (
          <div style={{ color: "rgba(255,255,255,0.65)" }}>
            Saved. Check back anytime.
          </div>
        )}
      </div>
    </div>
  );
}
