"use client";

/**
 * Day-1 Orch chat surface: minimal text chat that streams from /api/orch.
 * The subway-map visual lands Day 3 per the build plan. For now, the goal
 * is end-to-end proof: user types → Managed Agents session → Orch replies.
 */
import { useState, useRef, useEffect } from "react";
import { OrchCharacter, type OrchMood } from "./OrchCharacter";
import { ORCH_GREETING } from "@/ai/orch-prompt";

type Msg = { role: "orch" | "user"; text: string };

export function OrchChat() {
  const [messages, setMessages] = useState<Msg[]>([{ role: "orch", text: ORCH_GREETING }]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [mood, setMood] = useState<OrchMood>("idle");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setMessages((m) => [...m, { role: "user", text }, { role: "orch", text: "" }]);
    setInput("");
    setBusy(true);
    setMood("thinking");

    try {
      const res = await fetch("/api/orch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });
      if (!res.body) throw new Error("no stream body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });

        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;
          const ev = JSON.parse(payload) as { type: string; [k: string]: unknown };

          if (ev.type === "session.id" && typeof ev.id === "string") {
            setSessionId(ev.id);
          } else if (ev.type === "agent.text" && typeof ev.text === "string") {
            setMood("speaking");
            setMessages((m) => {
              const last = m[m.length - 1];
              if (last?.role === "orch") {
                return [...m.slice(0, -1), { role: "orch", text: last.text + ev.text }];
              }
              return m;
            });
          } else if (ev.type === "session.idle" || ev.type === "session.terminated") {
            setMood("idle");
            setBusy(false);
          } else if (ev.type === "error") {
            setMessages((m) => [
              ...m.slice(0, -1),
              { role: "orch", text: `(error: ${String(ev.message)})` },
            ]);
            setMood("idle");
            setBusy(false);
          }
        }
      }
    } catch (err) {
      setMessages((m) => [
        ...m.slice(0, -1),
        { role: "orch", text: `(network error: ${err instanceof Error ? err.message : String(err)})` },
      ]);
      setMood("idle");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-between px-6 py-10">
      <header className="w-full text-center">
        <div className="text-[10px] uppercase tracking-[0.4em] text-white/40">fixmyworkflow.today</div>
        <div className="mt-2 text-sm text-white/60">An honest AI consultant for every small business on earth.</div>
      </header>

      <section className="flex flex-col items-center gap-6">
        <OrchCharacter mood={mood} />

        <div
          ref={logRef}
          className="max-h-[50vh] w-full max-w-xl overflow-y-auto rounded-sm border border-white/10 bg-black/40 p-5 text-sm leading-relaxed"
        >
          {messages.map((m, i) => (
            <div key={i} className={m.role === "orch" ? "text-white" : "mt-3 text-[#ff5722]"}>
              <span className="mr-2 text-[10px] uppercase tracking-[0.3em] text-white/40">
                {m.role === "orch" ? "orch" : "you"}
              </span>
              {m.text || (m.role === "orch" && busy ? "…" : "")}
            </div>
          ))}
        </div>
      </section>

      <form
        className="mt-8 w-full max-w-xl"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className="flex items-center gap-2 rounded-sm border border-white/20 bg-black/60 px-3 py-2 focus-within:border-[#ff5722]">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => setMood("listening")}
            onBlur={() => !busy && setMood("idle")}
            disabled={busy}
            placeholder="Tell Orch what you do…"
            className="flex-1 bg-transparent text-sm text-white placeholder-white/30 outline-none"
            autoFocus
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="text-[10px] uppercase tracking-[0.3em] text-[#ff5722] disabled:text-white/20"
          >
            {busy ? "…" : "Send"}
          </button>
        </div>
        <div className="mt-2 text-center text-[10px] uppercase tracking-[0.3em] text-white/20">
          day 1 · managed agents skeleton · subway map lands day 3
        </div>
      </form>
    </div>
  );
}
