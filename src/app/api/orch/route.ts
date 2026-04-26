import { NextRequest, NextResponse } from "next/server";
import { anthropic } from "@/lib/anthropic";
import { ORCH_INTERVIEW_PROMPT } from "@/lib/orch-persona";
import { MODEL, type Message, type OrchResponse } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RequestBody {
  messages: Message[];
}

function safeParseOrchResponse(text: string): OrchResponse | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/, "")
    .replace(/\s*```$/, "");

  // First try: parse the whole cleaned text as JSON
  try {
    const obj = JSON.parse(cleaned);
    if (
      typeof obj.reply === "string" &&
      typeof obj.topicsCovered === "number" &&
      typeof obj.ready === "boolean"
    ) {
      return obj as OrchResponse;
    }
  } catch {
    // fall through
  }

  // Second try: model sometimes leaks prose before the JSON envelope.
  // Find the LAST {...} block in the text and parse that.
  const matches = [...cleaned.matchAll(/\{[\s\S]*?\}/g)];
  for (let i = matches.length - 1; i >= 0; i--) {
    try {
      const obj = JSON.parse(matches[i][0]);
      if (
        typeof obj.reply === "string" &&
        typeof obj.topicsCovered === "number" &&
        typeof obj.ready === "boolean"
      ) {
        return obj as OrchResponse;
      }
    } catch {
      // try next match
    }
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RequestBody;
    if (!body.messages || !Array.isArray(body.messages)) {
      return NextResponse.json({ error: "messages required" }, { status: 400 });
    }

    const result = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 600,
      system: [
        {
          type: "text",
          text: ORCH_INTERVIEW_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: body.messages.map((m) => ({ role: m.role, content: m.content })),
    });

    const textBlock = result.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "no text in response" }, { status: 502 });
    }

    let parsed = safeParseOrchResponse(textBlock.text);

    if (!parsed) {
      const retry = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 600,
        system: [
          {
            type: "text",
            text:
              ORCH_INTERVIEW_PROMPT +
              "\n\nIMPORTANT: your previous reply was not valid JSON. Reply with VALID JSON ONLY this time.",
            cache_control: { type: "ephemeral" },
          },
        ],
        messages: body.messages.map((m) => ({ role: m.role, content: m.content })),
      });
      const retryText = retry.content.find((b) => b.type === "text");
      if (retryText && retryText.type === "text") {
        parsed = safeParseOrchResponse(retryText.text);
      }
    }

    if (!parsed) {
      const userTurns = body.messages.filter((m) => m.role === "user").length;
      parsed = {
        reply: textBlock.text.slice(0, 600),
        topicsCovered: Math.min(5, userTurns),
        ready: userTurns >= 12,
      };
    }

    // Server-side pacing guard: never accept ready=true before the user has
    // actually had a real conversation. Model eagerness can fire ready early.
    const userTurns = body.messages.filter((m) => m.role === "user").length;
    const MIN_USER_TURNS = 8;
    const MAX_USER_TURNS = 15;
    if (parsed.ready && userTurns < MIN_USER_TURNS) {
      parsed.ready = false;
    }
    if (userTurns >= MAX_USER_TURNS) {
      parsed.ready = true;
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("orch route error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "unknown error" },
      { status: 500 },
    );
  }
}
