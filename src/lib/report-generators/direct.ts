import { anthropic } from "../anthropic";
import { ORCH_SYNTHESIZER_PROMPT } from "../orch-persona";
import { SPECIALISTS } from "../specialists";
import { TOOL_CATALOG } from "../tool-catalog";
import { MODEL, type Message, type Move, type Report, type ReportGenerator } from "../types";

const SPECIALIST_MODEL = MODEL;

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

function safeParseCandidates(text: string): SpecialistCandidate[] {
  try {
    const obj = JSON.parse(stripFences(text));
    if (Array.isArray(obj.candidates)) return obj.candidates;
    return [];
  } catch {
    return [];
  }
}

function safeParseReport(text: string): Move[] {
  try {
    const obj = JSON.parse(stripFences(text));
    if (Array.isArray(obj.moves)) return obj.moves as Move[];
    return [];
  } catch {
    return [];
  }
}

async function consultSpecialist(
  prompt: string,
  transcript: string,
): Promise<SpecialistCandidate[]> {
  const result = await anthropic.messages.create({
    model: SPECIALIST_MODEL,
    max_tokens: 800,
    system: [
      {
        type: "text",
        text: prompt,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Interview transcript:\n\n${transcript}\n\nReturn 1-2 candidate moves from your domain as JSON.`,
      },
    ],
  });
  const textBlock = result.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return [];
  return safeParseCandidates(textBlock.text);
}

export const directReportGenerator: ReportGenerator = {
  async generateReport(messages: Message[]): Promise<Report> {
    const transcript = transcriptText(messages);

    const allCandidates = (
      await Promise.all(SPECIALISTS.map((s) => consultSpecialist(s.prompt, transcript)))
    ).flat();

    if (allCandidates.length === 0) {
      return {
        moves: [
          {
            category: "OPS",
            title: "Talk to a real human",
            detail:
              "Specialists couldn't find moves from this transcript. Reach out to id2r directly.",
            costEstimate: "free",
            tool: { name: "Cal.com", why: "Book a call." },
          },
        ],
      };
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
