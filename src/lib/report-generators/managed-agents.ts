import { anthropic } from "../anthropic";
import { loadAgentRegistry } from "../agents";
import { ORCH_SYNTHESIZER_PROMPT } from "../orch-persona";
import { TOOL_CATALOG } from "../tool-catalog";
import { MODEL, type Message, type Move, type Report, type ReportGenerator } from "../types";

interface SpecialistCandidate {
  category: string;
  title: string;
  detail: string;
  costEstimate: string;
  tool: { name: string; why: string };
}

function transcriptText(messages: Message[]): string {
  return messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
}

function stripFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/, "")
    .replace(/\s*```$/, "");
}

function extractCandidates(text: string): SpecialistCandidate[] {
  const cleaned = stripFences(text);

  // First try: parse the entire cleaned text
  try {
    const obj = JSON.parse(cleaned);
    if (Array.isArray(obj.candidates)) return obj.candidates;
  } catch {
    // fall through
  }

  // Second try: find JSON blocks anywhere in the text
  const matches = [...cleaned.matchAll(/\{[\s\S]*?\}/g)];
  for (let i = matches.length - 1; i >= 0; i--) {
    try {
      const obj = JSON.parse(matches[i][0]);
      if (Array.isArray(obj.candidates)) return obj.candidates;
    } catch {
      // try next
    }
  }
  return [];
}

function safeParseReport(text: string): Move[] {
  const cleaned = stripFences(text);
  try {
    const obj = JSON.parse(cleaned);
    if (Array.isArray(obj.moves)) return obj.moves as Move[];
  } catch {
    // fall through
  }
  const matches = [...cleaned.matchAll(/\{[\s\S]*?\}/g)];
  for (let i = matches.length - 1; i >= 0; i--) {
    try {
      const obj = JSON.parse(matches[i][0]);
      if (Array.isArray(obj.moves)) return obj.moves as Move[];
    } catch {
      // try next
    }
  }
  return [];
}

interface SpecialistInvocation {
  category: string;
  agentId: string;
  agentVersion: number;
}

const SPECIALIST_TIMEOUT_MS = 45_000;

async function consultSpecialistAgent(
  invocation: SpecialistInvocation,
  environmentId: string,
  transcript: string,
): Promise<SpecialistCandidate[]> {
  const session = await anthropic.beta.sessions.create({
    agent: { type: "agent", id: invocation.agentId, version: invocation.agentVersion },
    environment_id: environmentId,
    title: `${invocation.category} consultation`,
  });

  const userPayload = `Interview transcript:\n\n${transcript}\n\nReturn 1-2 candidate moves from your domain as JSON.`;

  // Stream-first: open the stream, then send the message, so we don't miss early events.
  const collected: string[] = [];
  let done = false;
  const startedAt = Date.now();

  const streamPromise = (async () => {
    const stream = await anthropic.beta.sessions.events.stream(session.id);
    for await (const ev of stream) {
      if (Date.now() - startedAt > SPECIALIST_TIMEOUT_MS) {
        break;
      }
      if (ev.type === "agent.message") {
        for (const block of ev.content) {
          if (block.type === "text") {
            collected.push(block.text);
          }
        }
      } else if (ev.type === "session.status_idle" || ev.type === "session.status_terminated") {
        done = true;
        break;
      }
    }
  })();

  const sendPromise = anthropic.beta.sessions.events.send(session.id, {
    events: [
      {
        type: "user.message",
        content: [{ type: "text", text: userPayload }],
      },
    ],
  });

  await Promise.all([streamPromise, sendPromise]);

  if (!done && collected.length === 0) {
    return [];
  }

  return extractCandidates(collected.join(""));
}

export const managedAgentsReportGenerator: ReportGenerator = {
  async generateReport(messages: Message[]): Promise<Report> {
    const registry = loadAgentRegistry();
    const transcript = transcriptText(messages);

    const invocations: SpecialistInvocation[] = [
      { category: "OPS", agentId: registry.specialists.ops.id, agentVersion: registry.specialists.ops.version },
      { category: "FINANCE", agentId: registry.specialists.finance.id, agentVersion: registry.specialists.finance.version },
      { category: "MARKETING", agentId: registry.specialists.marketing.id, agentVersion: registry.specialists.marketing.version },
      { category: "CX", agentId: registry.specialists.cx.id, agentVersion: registry.specialists.cx.version },
      { category: "TECH", agentId: registry.specialists.tech.id, agentVersion: registry.specialists.tech.version },
    ];

    const allCandidates = (
      await Promise.all(
        invocations.map((inv) =>
          consultSpecialistAgent(inv, registry.environment_id, transcript).catch((err) => {
            console.error(`[managed-agents] ${inv.category} specialist failed:`, err);
            return [] as SpecialistCandidate[];
          }),
        ),
      )
    ).flat();

    if (allCandidates.length === 0) {
      throw new Error("All specialists returned empty. Falling back to Path A.");
    }

    const synth = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1500,
      system: [
        {
          type: "text",
          text: ORCH_SYNTHESIZER_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: `Interview transcript:\n\n${transcript}\n\nSpecialist candidates:\n${JSON.stringify(allCandidates, null, 2)}\n\nTool catalog (only recommend tools from this list):\n${JSON.stringify(TOOL_CATALOG, null, 2)}\n\nReturn the top 3 to 5 moves as JSON.`,
        },
      ],
    });

    const synthText = synth.content.find((b) => b.type === "text");
    if (!synthText || synthText.type !== "text") {
      return { moves: allCandidates.slice(0, 3) as Move[] };
    }
    const moves = safeParseReport(synthText.text);
    if (moves.length === 0) {
      return { moves: allCandidates.slice(0, 3) as Move[] };
    }
    return { moves: moves.slice(0, 5) };
  },
};
