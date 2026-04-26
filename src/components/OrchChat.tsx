"use client";

import { useEffect, useRef, useState } from "react";
import { OrchOrb, type OrbMood } from "./OrchOrb";
import { SpecialistOrbs } from "./SpecialistOrbs";
import { ORCH_FIRST_MESSAGE } from "@/lib/orch-persona";
import type { Message, Report } from "@/lib/types";

interface OrchChatProps {
  onReportReady: (report: Report) => void;
}

export function OrchChat({ onReportReady }: OrchChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: ORCH_FIRST_MESSAGE },
  ]);
  const [input, setInput] = useState("");
  const [mood, setMood] = useState<OrbMood>("idle");
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typingIndex, setTypingIndex] = useState(0);
  const [typedChars, setTypedChars] = useState(ORCH_FIRST_MESSAGE.length);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Typewriter effect: animate the latest assistant message char by char.
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant") return;
    if (messages.length === 1) return; // first message renders instantly
    setTypingIndex(messages.length - 1);
    setTypedChars(0);
    setMood("speaking");
    let i = 0;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      if (i >= last.content.length) {
        setMood("idle");
        return;
      }
      i += 1;
      setTypedChars(i);
      setTimeout(tick, 22);
    };
    setTimeout(tick, 80);
    return () => {
      cancelled = true;
    };
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    if (transitioning) return;
    if (input.length > 0) {
      setMood("listening");
    } else if (mood === "listening") {
      setMood("idle");
    }
  }, [input, transitioning, mood]);

  async function send() {
    const text = input.trim();
    if (!text || transitioning) return;
    setInput("");
    setError(null);
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setMood("thinking");

    try {
      const res = await fetch("/api/orch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const updated: Message[] = [
        ...next,
        { role: "assistant", content: data.reply },
      ];
      setMessages(updated);
      // Mood transitions to speaking/idle are driven by the typewriter effect.

      if (data.ready) {
        setTransitioning(true);
        setMood("thinking");
        const reportRes = await fetch("/api/report", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: updated }),
        });
        if (!reportRes.ok) {
          const err = await reportRes.json().catch(() => ({}));
          throw new Error(err.error || `Report HTTP ${reportRes.status}`);
        }
        const report = await reportRes.json();
        onReportReady(report);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something broke. Try again.");
      setMood("idle");
      setTransitioning(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "0 20px",
      }}
    >
      <div
        style={{
          position: "relative",
          height: 280,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <OrchOrb mood={mood} size={120} />
        <SpecialistOrbs active={transitioning} />
      </div>

      <div
        ref={scrollRef}
        style={{
          width: "100%",
          maxWidth: 640,
          maxHeight: 360,
          overflowY: "auto",
          padding: "12px 0 24px 0",
        }}
      >
        {messages.map((m, i) => {
          const isTyping =
            i === typingIndex &&
            m.role === "assistant" &&
            typedChars < m.content.length;
          const renderedText =
            i === typingIndex && m.role === "assistant"
              ? m.content.slice(0, typedChars)
              : m.content;
          return (
            <div
              key={i}
              style={{
                padding: "10px 0",
                color:
                  m.role === "assistant"
                    ? "rgba(255,255,255,0.9)"
                    : "rgba(255,255,255,0.6)",
                whiteSpace: "pre-wrap",
              }}
            >
              <span
                style={{
                  color: "rgba(255,255,255,0.25)",
                  marginRight: 10,
                  fontSize: 12,
                  letterSpacing: "0.1em",
                }}
              >
                {m.role === "assistant" ? "orch" : "you"}
              </span>
              {renderedText}
              {isTyping && <span className="cursor" />}
            </div>
          );
        })}
        {transitioning && (
          <div style={{ padding: "10px 0", color: "rgba(255,255,255,0.45)" }}>
            <span
              style={{
                color: "rgba(255,255,255,0.25)",
                marginRight: 10,
                fontSize: 12,
                letterSpacing: "0.1em",
              }}
            >
              orch
            </span>
            consulting the team
            <span className="cursor" />
          </div>
        )}
      </div>

      {!transitioning && (
        <div
          style={{
            width: "100%",
            maxWidth: 640,
            paddingTop: 12,
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="type your reply, hit enter"
            rows={2}
            autoFocus
            style={{
              width: "100%",
              padding: "12px 0",
              color: "rgba(255,255,255,0.9)",
              background: "transparent",
              resize: "none",
            }}
          />
          {error && (
            <div style={{ color: "#ff5722", fontSize: 13, paddingTop: 8 }}>
              {error}{" "}
              <button
                onClick={() => void send()}
                style={{
                  color: "#ff5722",
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
              >
                retry
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
